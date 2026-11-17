import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { db, DBDailyMetric } from '../../database/db';
import { WorkoutType, WorkoutLog, ExerciseEntry } from '../../types/workout';
import { USERS, ActiveUserId } from '../../types/goals';
import { formatDisplayDate, getTodayDateString } from '../../utils/dateUtils';
import { calculateMovingAverages, analyzeRecompTrend, calculateOneRepMax } from '../../utils/recompInsights';
import { UserSwitcher } from '../layout/UserSwitcher';
import {
  Scale,
  Dumbbell,
  TrendingDown,
  TrendingUp,
  Minus,
  Plus,
  Trash2,
  Edit2,
  Trophy,
  Activity,
  CheckCircle2,
  Sparkles,
  Info,
  Calendar,
  Users,
  Target,
  ArrowRight,
  ChevronRight,
  Flame,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import confetti from 'canvas-confetti';

export const BodyTrackingView: React.FC = () => {
  const {
    activeDate,
    activeUser,
    currentDayMetrics,
    updateDailyWeight,
    deleteDailyWeight,
    currentDayWorkouts,
    saveWorkout,
    deleteWorkout,
    nutritionTargets,
    userProfile,
    updateProfile,
    openLogWeightModal,
  } = useApp();

  const activeUserAccount = USERS.find((u) => u.id === activeUser) || USERS[0];
  const otherUser = USERS.find((u) => u.id !== activeUser) || USERS[1];

  // All historical metrics for activeUser
  const [allMetrics, setAllMetrics] = useState<DBDailyMetric[]>([]);
  const [timeframe, setTimeframe] = useState<'7D' | '14D' | '30D' | '90D' | 'ALL'>('30D');

  // Daily inline form states
  const [weightInput, setWeightInput] = useState<string>(
    currentDayMetrics?.weightKg ? String(currentDayMetrics.weightKg) : ''
  );
  const [waistInput, setWaistInput] = useState<string>(
    currentDayMetrics?.waistInches ? String(currentDayMetrics.waistInches) : ''
  );
  const [stepsInput, setStepsInput] = useState<string>(
    currentDayMetrics?.steps ? String(currentDayMetrics.steps) : ''
  );
  const [syncToBothUsers, setSyncToBothUsers] = useState<boolean>(false);
  const [weightSavedMessage, setWeightSavedMessage] = useState(false);

  // Workout form states
  const [workoutType, setWorkoutType] = useState<WorkoutType>('PUSH');
  const [workoutTitle, setWorkoutTitle] = useState('');
  const [duration, setDuration] = useState('60');
  const [workoutNotes, setWorkoutNotes] = useState('');
  const [exercises, setExercises] = useState<
    { exerciseName: string; weightKg: number; reps: number; setsCount: number }[]
  >([
    { exerciseName: 'Incline Dumbbell Press', weightKg: 26, reps: 8, setsCount: 3 },
  ]);

  // Sync inline form values when activeDate or currentDayMetrics change
  useEffect(() => {
    setWeightInput(currentDayMetrics?.weightKg ? String(currentDayMetrics.weightKg) : '');
    setWaistInput(currentDayMetrics?.waistInches ? String(currentDayMetrics.waistInches) : '');
    setStepsInput(currentDayMetrics?.steps ? String(currentDayMetrics.steps) : '');
  }, [activeDate, currentDayMetrics]);

  // Load all historical metrics for activeUser
  const loadUserMetrics = async () => {
    try {
      const rawMetrics = await db.dailyMetrics.toArray();
      const filtered = rawMetrics.filter((m) => {
        const u = m.userId || (m.date.startsWith('manav_') ? 'manav' : 'vaibhav');
        return u === activeUser;
      });

      const dateMap = new Map<string, DBDailyMetric>();
      filtered.forEach((m) => {
        const cleanDate = m.date.replace(/^(vaibhav_|manav_)/, '');
        const existing = dateMap.get(cleanDate);
        if (!existing || (m.updatedAt && (!existing.updatedAt || m.updatedAt > existing.updatedAt))) {
          dateMap.set(cleanDate, { ...m, date: cleanDate });
        }
      });

      const deduped = Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));
      setAllMetrics(deduped);
    } catch (err) {
      console.error('Failed to load metrics:', err);
    }
  };

  useEffect(() => {
    loadUserMetrics();
  }, [activeUser, activeDate, currentDayMetrics]);

  // Valid weight entries sorted chronologically
  const validWeightEntries = useMemo(() => {
    return allMetrics.filter((m) => m.weightKg && m.weightKg > 0);
  }, [allMetrics]);

  // Moving averages calculation
  const movingAverageData = useMemo(() => {
    return calculateMovingAverages(
      validWeightEntries.map((m) => ({ date: m.date, weightKg: m.weightKg }))
    );
  }, [validWeightEntries]);

  // Moving average lookup map
  const movingAvgMap = useMemo(() => {
    return new Map(movingAverageData.map((d) => [d.date, d.movingAvg7]));
  }, [movingAverageData]);

  // Chart data sliced by timeframe
  const chartData = useMemo(() => {
    if (movingAverageData.length === 0) return [];
    if (timeframe === 'ALL') return movingAverageData;

    const daysCount = timeframe === '7D' ? 7 : timeframe === '14D' ? 14 : timeframe === '30D' ? 30 : 90;
    return movingAverageData.slice(-daysCount);
  }, [movingAverageData, timeframe]);

  // Calculate domain min and max for chart YAxis
  const yDomain = useMemo(() => {
    if (chartData.length === 0) return [60, 90];
    const vals: number[] = [];
    chartData.forEach((d) => {
      if (d.weight) vals.push(d.weight);
      if (d.movingAvg7) vals.push(d.movingAvg7);
    });
    if (userProfile.targetWeightKg) vals.push(userProfile.targetWeightKg);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    return [Math.floor(min - 0.5), Math.ceil(max + 0.5)];
  }, [chartData, userProfile.targetWeightKg]);

  // Aggregated Weight & Trend Statistics
  const stats = useMemo(() => {
    if (validWeightEntries.length === 0) {
      const w = userProfile.weightKg || 78.0;
      return {
        currentWeight: w,
        currentWeightLbs: (w * 2.20462).toFixed(1),
        startingWeight: w,
        netChangeKg: 0,
        sevenDayAvg: w,
        sevenDayChange: null,
        targetWeightKg: userProfile.targetWeightKg || null,
        distToTargetKg: userProfile.targetWeightKg ? Math.abs(w - userProfile.targetWeightKg).toFixed(1) : null,
        targetProgressPct: null,
        latestDate: null,
        startingWaist: userProfile.waistInches || null,
        latestWaist: userProfile.waistInches || null,
        waistChange: null,
        totalWeighIns: 0,
      };
    }

    const latest = validWeightEntries[validWeightEntries.length - 1];
    const first = validWeightEntries[0];
    const currentWeight = latest.weightKg!;
    const currentWeightLbs = (currentWeight * 2.20462).toFixed(1);
    const startingWeight = first.weightKg!;
    const netChangeKg = Number((currentWeight - startingWeight).toFixed(2));

    // 7-day average from latest entries
    const recent7 = validWeightEntries.slice(-7);
    const sevenDayAvg = Number(
      (recent7.reduce((sum, m) => sum + m.weightKg!, 0) / recent7.length).toFixed(2)
    );

    // Rate of change over previous week
    let sevenDayChange: number | null = null;
    if (validWeightEntries.length >= 14) {
      const prior7 = validWeightEntries.slice(-14, -7);
      const priorAvg = prior7.reduce((sum, m) => sum + m.weightKg!, 0) / prior7.length;
      sevenDayChange = Number((sevenDayAvg - priorAvg).toFixed(2));
    } else if (validWeightEntries.length >= 2) {
      sevenDayChange = Number(
        (currentWeight - validWeightEntries[validWeightEntries.length - 2].weightKg!).toFixed(2)
      );
    }

    // Target Weight calculation
    const targetWeight = userProfile.targetWeightKg;
    let distToTargetKg: string | null = null;
    let targetProgressPct: number | null = null;

    if (targetWeight) {
      distToTargetKg = Math.abs(currentWeight - targetWeight).toFixed(1);
      const totalSpan = Math.abs(startingWeight - targetWeight);
      if (totalSpan > 0) {
        const achieved = Math.abs(startingWeight - currentWeight);
        targetProgressPct = Math.min(100, Math.max(0, Math.round((achieved / totalSpan) * 100)));
      }
    }

    // Waist measurements
    const waistEntries = allMetrics.filter((m) => m.waistInches && m.waistInches > 0);
    const startingWaist = waistEntries.length > 0 ? waistEntries[0].waistInches : null;
    const latestWaist =
      waistEntries.length > 0
        ? waistEntries[waistEntries.length - 1].waistInches
        : userProfile.waistInches || null;
    const waistChange =
      startingWaist && latestWaist ? Number((latestWaist - startingWaist).toFixed(1)) : null;

    return {
      currentWeight,
      currentWeightLbs,
      startingWeight,
      netChangeKg,
      sevenDayAvg,
      sevenDayChange,
      targetWeightKg: targetWeight || null,
      distToTargetKg,
      targetProgressPct,
      latestDate: latest.date,
      startingWaist,
      latestWaist,
      waistChange,
      totalWeighIns: validWeightEntries.length,
    };
  }, [validWeightEntries, allMetrics, userProfile]);

  // History table items (newest first)
  const historyList = useMemo(() => {
    const list = [...validWeightEntries].reverse();
    return list.map((item, idx) => {
      // Find delta compared to chronological previous day (idx + 1 in reversed list)
      const prevItem = list[idx + 1];
      const delta =
        prevItem && prevItem.weightKg
          ? Number((item.weightKg! - prevItem.weightKg).toFixed(2))
          : null;

      const movingAvg = movingAvgMap.get(item.date);

      return {
        ...item,
        delta,
        movingAvg,
      };
    });
  }, [validWeightEntries, movingAvgMap]);

  // Recomp trend interpretation across all real metrics
  const recompAnalysis = useMemo(() => {
    return analyzeRecompTrend(allMetrics, [2100], [135], nutritionTargets);
  }, [allMetrics, nutritionTargets]);

  // Inline measurement save handler
  const handleSaveMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = weightInput ? parseFloat(weightInput) : undefined;
    const waist = waistInput ? parseFloat(waistInput) : undefined;
    const st = stepsInput ? parseInt(stepsInput, 10) : undefined;

    if (syncToBothUsers) {
      // Save for both Vaibhav and Manav
      await Promise.all([
        updateDailyWeight(w, waist, st, activeDate, 'vaibhav'),
        updateDailyWeight(w, waist, st, activeDate, 'manav'),
      ]);
      await updateProfile({
        ...userProfile,
        weightKg: w !== undefined ? w : userProfile.weightKg,
        waistInches: waist !== undefined ? waist : userProfile.waistInches,
      });
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
    } else {
      // Save for active user
      await updateDailyWeight(w, waist, st, activeDate, activeUser);
      if (w !== undefined || waist !== undefined) {
        await updateProfile({
          ...userProfile,
          weightKg: w !== undefined ? w : userProfile.weightKg,
          waistInches: waist !== undefined ? waist : userProfile.waistInches,
        });
      }
    }

    await loadUserMetrics();
    setWeightSavedMessage(true);
    setTimeout(() => setWeightSavedMessage(false), 3000);
  };

  // Workout handlers
  const handleAddExerciseRow = () => {
    setExercises([...exercises, { exerciseName: '', weightKg: 0, reps: 0, setsCount: 3 }]);
  };

  const handleRemoveExerciseRow = (index: number) => {
    setExercises(exercises.filter((_, i) => i !== index));
  };

  const handleSaveWorkout = async (e: React.FormEvent) => {
    e.preventDefault();

    const formattedExercises: ExerciseEntry[] = exercises
      .filter((ex) => ex.exerciseName.trim().length > 0)
      .map((ex, idx) => {
        const oneRM = calculateOneRepMax(ex.weightKg, ex.reps);
        return {
          id: `ex_${Date.now()}_${idx}`,
          exerciseName: ex.exerciseName.trim(),
          estimatedOneRepMaxKg: oneRM,
          sets: Array.from({ length: ex.setsCount }, (_, sIdx) => ({
            setNumber: sIdx + 1,
            weightKg: ex.weightKg,
            reps: ex.reps,
          })),
        };
      });

    const newWorkout: WorkoutLog = {
      id: `workout_${Date.now()}`,
      date: activeDate,
      type: workoutType,
      title:
        workoutTitle.trim() ||
        `${workoutType.charAt(0) + workoutType.slice(1).toLowerCase()} Workout`,
      durationMinutes: parseInt(duration, 10) || 60,
      exercises: formattedExercises,
      notes: workoutNotes.trim() || undefined,
    };

    await saveWorkout(newWorkout);

    // Reset form
    setWorkoutTitle('');
    setWorkoutNotes('');
    setExercises([{ exerciseName: '', weightKg: 0, reps: 0, setsCount: 3 }]);
  };

  const handleDeleteWeighIn = async (date: string) => {
    if (confirm(`Remove body weight log for ${formatDisplayDate(date)}?`)) {
      await deleteDailyWeight(date, activeUser);
      await loadUserMetrics();
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* 1. Header with User Context and Log Weight Action */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Body Recomposition & Weight Analytics
            </span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-xs font-semibold text-slate-500">
              {formatDisplayDate(activeDate)}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            {activeUserAccount.name}'s Weight Journey & Trends
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track daily scale weigh-ins, 7-day moving averages, waist measurements, and workouts.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* User Switcher */}
          <UserSwitcher variant="compact" />

          {/* Primary Action: Log Body Weight */}
          <button
            onClick={() => openLogWeightModal(activeDate, activeUser)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all"
          >
            <Scale className="w-4 h-4" />
            <span>Log Body Weight</span>
          </button>
        </div>
      </div>

      {/* 2. Top KPI Cards: Current Weight, 7-Day Avg, Net Change, Target Progress */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Latest Scale Weight */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-blue-500" />
              Current Weight
            </span>
            {stats.latestDate && (
              <span className="text-[10px] text-slate-400 font-semibold">
                {stats.latestDate === getTodayDateString() ? 'Today' : stats.latestDate}
              </span>
            )}
          </div>
          <div className="my-2">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              {stats.currentWeight} <span className="text-sm font-bold text-slate-400">kg</span>
            </div>
            <div className="text-xs text-slate-500 font-semibold mt-0.5">
              ≈ {stats.currentWeightLbs} lbs
            </div>
          </div>
          <div className="text-[11px] text-slate-400 font-medium">
            {stats.totalWeighIns} logged weigh-in{stats.totalWeighIns === 1 ? '' : 's'}
          </div>
        </div>

        {/* Card 2: 7-Day Moving Average */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-500" />
              7-Day Moving Avg
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              Noise Free
            </span>
          </div>
          <div className="my-2">
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
              {stats.sevenDayAvg} <span className="text-sm font-bold text-slate-400">kg</span>
            </div>
            <div className="text-xs font-bold mt-0.5 flex items-center gap-1">
              {stats.sevenDayChange !== null ? (
                stats.sevenDayChange < 0 ? (
                  <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                    <TrendingDown className="w-3.5 h-3.5" />
                    {stats.sevenDayChange} kg / wk
                  </span>
                ) : stats.sevenDayChange > 0 ? (
                  <span className="text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                    <TrendingUp className="w-3.5 h-3.5" />
                    +{stats.sevenDayChange} kg / wk
                  </span>
                ) : (
                  <span className="text-slate-500 flex items-center gap-0.5">
                    <Minus className="w-3.5 h-3.5" /> 0.0 kg / wk
                  </span>
                )
              ) : (
                <span className="text-slate-400 font-normal">Need 7+ logs for weekly rate</span>
              )}
            </div>
          </div>
          <div className="text-[11px] text-slate-400 font-medium">
            Smooths daily water swings
          </div>
        </div>

        {/* Card 3: Net Weight & Waist Change */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500" />
              Net Change
            </span>
            <span className="text-[10px] text-slate-400 font-semibold">Since Start</span>
          </div>
          <div className="my-2">
            <div
              className={`text-2xl sm:text-3xl font-black tracking-tight ${
                stats.netChangeKg < 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : stats.netChangeKg > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              {stats.netChangeKg > 0 ? `+${stats.netChangeKg}` : stats.netChangeKg}{' '}
              <span className="text-sm font-bold text-slate-400">kg</span>
            </div>
            <div className="text-xs text-slate-500 font-semibold mt-0.5">
              From {stats.startingWeight} kg
            </div>
          </div>
          <div className="text-[11px] text-slate-400 font-medium">
            {stats.waistChange !== null ? (
              <span className="text-blue-600 dark:text-blue-400 font-bold">
                Waist: {stats.waistChange > 0 ? `+${stats.waistChange}` : stats.waistChange}" (Now {stats.latestWaist}")
              </span>
            ) : (
              `Waist: ${stats.latestWaist ? `${stats.latestWaist}"` : 'Not logged'}`
            )}
          </div>
        </div>

        {/* Card 4: Target Weight Progress */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="flex items-center gap-1.5">
              <Target className="w-4 h-4 text-purple-500" />
              Target Goal
            </span>
            {stats.targetWeightKg && (
              <span className="text-[10px] font-extrabold text-purple-600 dark:text-purple-400">
                {stats.targetWeightKg} kg
              </span>
            )}
          </div>
          <div className="my-2">
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              {stats.distToTargetKg !== null ? (
                <>
                  {stats.distToTargetKg} <span className="text-sm font-bold text-slate-400">kg to go</span>
                </>
              ) : (
                <span className="text-lg text-slate-400">Set in Settings</span>
              )}
            </div>
            {stats.targetProgressPct !== null && (
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 mt-2 overflow-hidden">
                <div
                  className="bg-purple-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${stats.targetProgressPct}%` }}
                />
              </div>
            )}
          </div>
          <div className="text-[11px] text-slate-400 font-medium">
            {stats.targetProgressPct !== null
              ? `${stats.targetProgressPct}% of deficit goal achieved`
              : 'Goal: Sustainable Fat Loss'}
          </div>
        </div>
      </div>

      {/* 3. Weight Analysis Over Time Card with Interactive Chart */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-blue-500" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                Weight Trend Analysis Over Time
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Scale weights fluctuate daily due to hydration, glycogen, and sodium. The 7-day average reflects true fat loss.
            </p>
          </div>

          {/* Timeframe selector */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {(['7D', '14D', '30D', '90D', 'ALL'] as const).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                  timeframe === tf
                    ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs font-bold pt-1 flex-wrap">
          <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
            <span>Daily Scale Weight (kg)</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <span className="w-3 h-0.5 bg-emerald-500" />
            <span>7-Day Moving Average</span>
          </div>
          {userProfile.targetWeightKg && (
            <div className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400">
              <span className="w-3 h-0.5 border-b-2 border-dashed border-purple-500" />
              <span>Target Weight ({userProfile.targetWeightKg} kg)</span>
            </div>
          )}
        </div>

        {/* Chart View */}
        {chartData.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
            <Scale className="w-8 h-8 text-slate-400 mb-2" />
            <div className="text-sm font-bold text-slate-700 dark:text-slate-300">
              No weight data logged yet for {activeUserAccount.name}
            </div>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">
              Use the "Log Body Weight" button above to log your morning scale weight.
            </p>
            <button
              onClick={() => openLogWeightModal(activeDate, activeUser)}
              className="mt-3 px-3.5 py-1.5 rounded-xl bg-blue-600 text-white font-bold text-xs"
            >
              + Log First Weigh-In
            </button>
          </div>
        ) : (
          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(val) => {
                    const parts = val.split('-');
                    return `${parts[1]}/${parts[2]}`;
                  }}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                />
                <YAxis
                  domain={yDomain}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  unit=" kg"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    borderRadius: '16px',
                    color: '#f8fafc',
                    fontSize: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                  }}
                  formatter={(val: any, name?: any): any => {
                    const num = Number(val);
                    if (name === 'Scale Weight') {
                      return [`${num} kg (${(num * 2.20462).toFixed(1)} lbs)`, 'Scale Weight'];
                    }
                    if (name === '7-Day Avg') {
                      return [`${num} kg`, '7-Day Moving Avg'];
                    }
                    return [val, name];
                  }}
                  labelFormatter={(label) => formatDisplayDate(String(label))}
                />
                {userProfile.targetWeightKg && (
                  <ReferenceLine
                    y={userProfile.targetWeightKg}
                    stroke="#a855f7"
                    strokeDasharray="4 4"
                    label={{
                      value: `Target: ${userProfile.targetWeightKg}kg`,
                      position: 'insideBottomRight',
                      fill: '#a855f7',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  />
                )}
                {/* Daily scale weight (points and line) */}
                <Line
                  type="monotone"
                  dataKey="weight"
                  name="Scale Weight"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 4, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6, fill: '#2563eb' }}
                  connectNulls
                />
                {/* 7-Day Moving average smooth curve */}
                <Line
                  type="monotone"
                  dataKey="movingAvg7"
                  name="7-Day Avg"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5, fill: '#059669' }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 4. Weigh-in History Log Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-500" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                Weigh-In History Log ({historyList.length})
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Chronological log of morning weigh-ins, 7-day moving averages, and waist measurements for {activeUserAccount.name}.
            </p>
          </div>

          <button
            onClick={() => openLogWeightModal(activeDate, activeUser)}
            className="self-start sm:self-auto text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Weigh-in</span>
          </button>
        </div>

        {historyList.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">
            No history recorded yet. Click "Log Body Weight" above to add your first entry.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Weight (kg)</th>
                  <th className="py-2.5 px-3">Weight (lbs)</th>
                  <th className="py-2.5 px-3">7-Day Avg</th>
                  <th className="py-2.5 px-3">Daily Delta</th>
                  <th className="py-2.5 px-3">Waist</th>
                  <th className="py-2.5 px-3">Steps</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-semibold">
                {historyList.slice(0, 15).map((row) => (
                  <tr
                    key={row.date}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <span>{formatDisplayDate(row.date)}</span>
                      {row.date === getTodayDateString() && (
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          TODAY
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-extrabold text-slate-900 dark:text-slate-100 text-sm">
                      {row.weightKg} kg
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {(row.weightKg! * 2.20462).toFixed(1)} lbs
                    </td>
                    <td className="py-2.5 px-3 font-bold text-emerald-600 dark:text-emerald-400">
                      {row.movingAvg ? `${row.movingAvg} kg` : '—'}
                    </td>
                    <td className="py-2.5 px-3">
                      {row.delta !== null ? (
                        row.delta < 0 ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                            <TrendingDown className="w-3 h-3" />
                            {row.delta} kg
                          </span>
                        ) : row.delta > 0 ? (
                          <span className="text-amber-600 dark:text-amber-400 font-bold flex items-center gap-0.5">
                            <TrendingUp className="w-3 h-3" />
                            +{row.delta} kg
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">0.0 kg</span>
                        )
                      ) : (
                        <span className="text-slate-300 dark:text-slate-600">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                      {row.waistInches ? `${row.waistInches}"` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                      {row.steps ? `${row.steps.toLocaleString()}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openLogWeightModal(row.date, activeUser)}
                          title="Edit weigh-in"
                          className="p-1 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteWeighIn(row.date)}
                          title="Delete entry"
                          className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {historyList.length > 15 && (
              <p className="text-[11px] text-slate-400 text-center pt-3 font-medium">
                Showing latest 15 weigh-ins of {historyList.length} total records.
              </p>
            )}
          </div>
        )}
      </div>

      {/* 5. Bottom Two Columns: Daily Quick Entry & Recomp Engine (Left) + Workouts (Right) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left Column: Daily Quick Entry Form & Recomp Science */}
        <div className="md:col-span-5 space-y-5">
          {/* Daily Quick Entry Form */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-100">
                <Scale className="w-4 h-4 text-blue-500" />
                <span>Log For {formatDisplayDate(activeDate)}</span>
              </div>
              <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                User: {activeUserAccount.name}
              </span>
            </div>

            <form onSubmit={handleSaveMetrics} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Morning Scale Weight (kg) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="30"
                    max="250"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    placeholder="e.g. 78.4"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-extrabold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    kg
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Waist (inches)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={waistInput}
                    onChange={(e) => setWaistInput(e.target.value)}
                    placeholder="e.g. 33.0"
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Daily Steps
                  </label>
                  <input
                    type="number"
                    value={stepsInput}
                    onChange={(e) => setStepsInput(e.target.value)}
                    placeholder="e.g. 10000"
                    className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Option to apply changes to both users */}
              <div className="pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={syncToBothUsers}
                    onChange={(e) => setSyncToBothUsers(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-blue-500" />
                    Also apply to {otherUser.name}
                  </span>
                </label>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all"
              >
                Save Measurements
              </button>

              {weightSavedMessage && (
                <p className="text-xs font-bold text-emerald-600 text-center animate-fadeIn">
                  ✓ Measurements recorded successfully!
                </p>
              )}
            </form>
          </div>

          {/* Recomposition Interpretation Engine Card */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-5 shadow-lg border border-slate-800 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-blue-300">
                Recomposition Science Engine
              </h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Scale weight fluctuates naturally with water, sodium, and digestion. We evaluate long-term moving averages alongside training performance.
            </p>

            <div className="p-3.5 rounded-2xl bg-white/10 border border-white/10 text-xs leading-relaxed text-slate-200 font-medium">
              "{recompAnalysis.observation}"
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Key Science Principles:
              </span>
              <div className="text-[11px] text-slate-300 space-y-1 pl-4 list-disc">
                <div>• Muscle gain is confirmed by progressive overload in training sessions.</div>
                <div>• Fat loss is validated by 7-day moving averages and shrinking waist size.</div>
                <div>• Sodium and carb refeds cause temporary water weight spikes without fat gain.</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Workout Logger & Sessions */}
        <div className="md:col-span-7 space-y-5">
          {/* Add Workout Form */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-100">
                <Dumbbell className="w-4 h-4 text-emerald-500" />
                <span>Log Training Session</span>
              </div>
              <span className="text-xs text-slate-400">Date: {formatDisplayDate(activeDate)}</span>
            </div>

            <form onSubmit={handleSaveWorkout} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Workout Type
                  </label>
                  <select
                    value={workoutType}
                    onChange={(e) => setWorkoutType(e.target.value as WorkoutType)}
                    className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    <option value="PUSH">Push (Chest/Shoulders/Triceps)</option>
                    <option value="PULL">Pull (Back/Biceps)</option>
                    <option value="LEGS">Legs (Quads/Hamstrings/Calves)</option>
                    <option value="UPPER">Upper Body</option>
                    <option value="LOWER">Lower Body</option>
                    <option value="FULL_BODY">Full Body</option>
                    <option value="CARDIO">Cardio / Conditioning</option>
                    <option value="SPORTS">Sports / Badminton / Football</option>
                    <option value="REST">Rest & Active Recovery</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Session Title
                  </label>
                  <input
                    type="text"
                    value={workoutTitle}
                    onChange={(e) => setWorkoutTitle(e.target.value)}
                    placeholder="e.g. Heavy Incline Bench"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold"
                  />
                </div>
              </div>

              {/* Exercise Rows */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Key Exercises & Weights
                  </label>
                  <button
                    type="button"
                    onClick={handleAddExerciseRow}
                    className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Exercise</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {exercises.map((ex, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/60"
                    >
                      <input
                        type="text"
                        placeholder="Exercise (e.g. Barbell Squat)"
                        value={ex.exerciseName}
                        onChange={(e) => {
                          const updated = [...exercises];
                          updated[idx].exerciseName = e.target.value;
                          setExercises(updated);
                        }}
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-semibold"
                      />
                      <input
                        type="number"
                        placeholder="kg"
                        value={ex.weightKg || ''}
                        onChange={(e) => {
                          const updated = [...exercises];
                          updated[idx].weightKg = parseFloat(e.target.value) || 0;
                          setExercises(updated);
                        }}
                        className="w-16 px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold text-center"
                      />
                      <input
                        type="number"
                        placeholder="reps"
                        value={ex.reps || ''}
                        onChange={(e) => {
                          const updated = [...exercises];
                          updated[idx].reps = parseInt(e.target.value, 10) || 0;
                          setExercises(updated);
                        }}
                        className="w-16 px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-bold text-center"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveExerciseRow(idx)}
                        className="p-1 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
              >
                <Dumbbell className="w-4 h-4" />
                <span>Save Workout Session</span>
              </button>
            </form>
          </div>

          {/* Logged Workouts on this Date */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
              Workouts Logged on {formatDisplayDate(activeDate)}
            </h4>

            {currentDayWorkouts.length === 0 ? (
              <p className="text-xs text-slate-400 p-4 text-center">
                No workouts recorded on this day.
              </p>
            ) : (
              currentDayWorkouts.map((w) => (
                <div
                  key={w.id}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {w.type}
                      </span>
                      <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                        {w.title}
                      </span>
                      <span className="text-xs text-slate-400">({w.durationMinutes} mins)</span>
                    </div>

                    {w.exercises.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {w.exercises.map((ex) => (
                          <span
                            key={ex.id}
                            className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                          >
                            {ex.exerciseName}: {ex.sets[0]?.weightKg}kg × {ex.sets[0]?.reps} (1RM: ~{ex.estimatedOneRepMaxKg}kg)
                          </span>
                        ))}
                      </div>
                    )}

                    {w.notes && (
                      <p className="text-xs text-slate-500 italic mt-1">{w.notes}</p>
                    )}
                  </div>

                  <button
                    onClick={() => deleteWorkout(w.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
