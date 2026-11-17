import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { db, DBMealLogItem, DBDailyMetric } from '../../database/db';
import { WorkoutLog } from '../../types/workout';
import { aggregateNutrition } from '../../utils/nutritionMath';
import {
  getPastNDays,
  getTodayDateString,
  formatDisplayDate,
  getDaysInMonth,
} from '../../utils/dateUtils';
import { calculateMovingAverages, analyzeRecompTrend } from '../../utils/recompInsights';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import {
  BarChart3,
  TrendingDown,
  TrendingUp,
  Award,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Dumbbell,
  Flame,
  Scale,
  Sparkles,
} from 'lucide-react';
import { UserSwitcher } from '../layout/UserSwitcher';

export const AnalyticsView: React.FC = () => {
  const { nutritionTargets, userProfile, activeDate, activeUser } = useApp();

  const [activeTab, setActiveTab] = useState<'WEEKLY' | 'MONTHLY' | 'CHARTS'>('WEEKLY');
  const [allLogs, setAllLogs] = useState<DBMealLogItem[]>([]);
  const [allMetrics, setAllMetrics] = useState<DBDailyMetric[]>([]);
  const [allWorkouts, setAllWorkouts] = useState<WorkoutLog[]>([]);

  useEffect(() => {
    const loadAll = async () => {
      const [meals, metrics, workouts] = await Promise.all([
        db.mealLogs.toArray(),
        db.dailyMetrics.toArray(),
        db.workouts.toArray(),
      ]);

      const userMeals = meals.filter((m) => (m.userId || 'vaibhav') === activeUser);
      const userMetrics = metrics.filter((m) => (m.userId || (m.date.startsWith('manav_') ? 'manav' : 'vaibhav')) === activeUser);

      setAllLogs(userMeals);
      setAllMetrics(userMetrics);
      setAllWorkouts(workouts);
    };
    loadAll();
  }, [activeDate, activeUser]);

  // Group meals by date
  const mealsByDate = useMemo(() => {
    const map = new Map<string, DBMealLogItem[]>();
    allLogs.forEach((m) => {
      if (!map.has(m.date)) map.set(m.date, []);
      map.get(m.date)!.push(m);
    });
    return map;
  }, [allLogs]);

  // Group metrics by date
  const metricsByDate = useMemo(() => {
    const map = new Map<string, DBDailyMetric>();
    allMetrics.forEach((m) => {
      const cleanDate = m.date.replace(/^(vaibhav_|manav_)/, '');
      map.set(cleanDate, m);
    });
    return map;
  }, [allMetrics]);

  // -------------------------------------------------------------
  // WEEKLY METRICS (Past 7 days)
  // -------------------------------------------------------------
  const past7Dates = useMemo(() => getPastNDays(activeDate, 7), [activeDate]);

  const weeklyData = useMemo(() => {
    let totalCals = 0;
    let totalProt = 0;
    let totalCarbs = 0;
    let totalFat = 0;
    let totalFiber = 0;
    let daysWithMeals = 0;
    let proteinAdherentDays = 0;
    let calorieAdherentDays = 0;

    const weights: number[] = [];
    const dayStats: { date: string; calories: number; protein: number }[] = [];

    past7Dates.forEach((d) => {
      const items = mealsByDate.get(d) || [];
      const m = metricsByDate.get(d);
      if (m?.weightKg && m.weightKg > 0) weights.push(m.weightKg);

      if (items.length > 0) {
        daysWithMeals++;
        const nut = aggregateNutrition(items);
        totalCals += nut.calories;
        totalProt += nut.protein;
        totalCarbs += nut.carbs;
        totalFat += nut.fat;
        totalFiber += nut.fiber;

        if (nut.protein >= nutritionTargets.protein * 0.9) proteinAdherentDays++;
        if (Math.abs(nut.calories - nutritionTargets.calories) <= nutritionTargets.calories * 0.15) {
          calorieAdherentDays++;
        }

        dayStats.push({ date: d, calories: nut.calories, protein: nut.protein });
      }
    });

    const divisor = daysWithMeals || 1;
    const avgCal = Math.round(totalCals / divisor);
    const avgProt = Math.round(totalProt / divisor);
    const avgCarbs = Math.round(totalCarbs / divisor);
    const avgFat = Math.round(totalFat / divisor);
    const avgFiber = Math.round(totalFiber / divisor);

    // Best / weakest day by protein
    const sortedDays = [...dayStats].sort((a, b) => b.protein - a.protein);
    const bestDay = sortedDays[0];
    const weakestDay = sortedDays[sortedDays.length - 1];

    const weeklyWorkouts = allWorkouts.filter((w) => past7Dates.includes(w.date)).length;

    return {
      daysLogged: daysWithMeals,
      avgCal,
      avgProt,
      avgCarbs,
      avgFat,
      avgFiber,
      proteinAdherence: Math.round((proteinAdherentDays / 7) * 100),
      calorieAdherence: Math.round((calorieAdherentDays / 7) * 100),
      weeklyWorkouts,
      weights,
      bestDay,
      weakestDay,
    };
  }, [past7Dates, mealsByDate, metricsByDate, nutritionTargets, allWorkouts]);

  // -------------------------------------------------------------
  // MONTHLY REPORT (Current Month, e.g. September 2026)
  // -------------------------------------------------------------
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  const monthDates = useMemo(() => {
    return getDaysInMonth(selectedYear, selectedMonthIndex);
  }, [selectedYear, selectedMonthIndex]);

  const monthName = new Date(selectedYear, selectedMonthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const monthlyReport = useMemo(() => {
    let totalCals = 0;
    let totalProt = 0;
    let totalCarbs = 0;
    let totalFat = 0;
    let daysLogged = 0;
    let proteinHits = 0;
    let calHits = 0;

    const weights: { date: string; weight: number }[] = [];

    monthDates.forEach((d) => {
      const items = mealsByDate.get(d) || [];
      const m = metricsByDate.get(d);
      if (m?.weightKg && m.weightKg > 0) {
        weights.push({ date: d, weight: m.weightKg });
      }

      if (items.length > 0) {
        daysLogged++;
        const nut = aggregateNutrition(items);
        totalCals += nut.calories;
        totalProt += nut.protein;
        totalCarbs += nut.carbs;
        totalFat += nut.fat;

        if (nut.protein >= nutritionTargets.protein * 0.9) proteinHits++;
        if (Math.abs(nut.calories - nutritionTargets.calories) <= nutritionTargets.calories * 0.15) {
          calHits++;
        }
      }
    });

    const divisor = daysLogged || 1;
    const avgCal = Math.round(totalCals / divisor);
    const avgProt = Math.round(totalProt / divisor);
    const avgCarbs = Math.round(totalCarbs / divisor);
    const avgFat = Math.round(totalFat / divisor);

    const monthWorkouts = allWorkouts.filter((w) => monthDates.includes(w.date)).length;

    weights.sort((a, b) => a.date.localeCompare(b.date));
    const startWeight = weights.length > 0 ? weights[0].weight : userProfile.weightKg;
    const currentWeight = weights.length > 0 ? weights[weights.length - 1].weight : userProfile.weightKg;
    const weightChange = Number((currentWeight - startWeight).toFixed(1));

    // What's working / What to improve
    const whatsWorking: string[] = [];
    const whatToImprove: string[] = [];

    if (avgProt >= nutritionTargets.protein * 0.9) {
      whatsWorking.push(`Protein consistency is excellent: averaging ${avgProt}g/day (Target: ${nutritionTargets.protein}g).`);
    } else {
      whatToImprove.push(`Average protein (${avgProt}g) is below your target of ${nutritionTargets.protein}g.`);
    }

    if (monthWorkouts >= 12) {
      whatsWorking.push(`Strong training adherence: logged ${monthWorkouts} workouts this month.`);
    } else {
      whatToImprove.push(`Training frequency is low (${monthWorkouts} workouts). Aim for at least 3-4 sessions per week.`);
    }

    if (daysLogged >= 20) {
      whatsWorking.push(`High data consistency: logged food on ${daysLogged} days this month.`);
    } else {
      whatToImprove.push('Logging consistency could be improved to give a clearer picture of weekly caloric trends.');
    }

    if (weightChange < 0 && userProfile.goalType === 'FAT_LOSS') {
      whatsWorking.push(`Healthy weight trajectory: net downward change of ${Math.abs(weightChange)} kg.`);
    }

    return {
      monthName,
      startWeight,
      currentWeight,
      weightChange,
      avgCal,
      avgProt,
      avgCarbs,
      avgFat,
      proteinAdherence: Math.round((proteinHits / (daysLogged || 1)) * 100),
      calorieAdherence: Math.round((calHits / (daysLogged || 1)) * 100),
      daysLogged,
      totalDays: monthDates.length,
      workoutsCount: monthWorkouts,
      whatsWorking,
      whatToImprove,
    };
  }, [monthDates, monthName, mealsByDate, metricsByDate, nutritionTargets, allWorkouts, userProfile]);

  // -------------------------------------------------------------
  // RECHARTS DATA (Past 30 Days)
  // -------------------------------------------------------------
  const chartData = useMemo(() => {
    const past30Dates = getPastNDays(activeDate, 30);
    const movingAvgList = calculateMovingAverages(allMetrics);
    const movingMap = new Map(movingAvgList.map((m) => [m.date, m]));

    return past30Dates.map((d) => {
      const items = mealsByDate.get(d) || [];
      const nut = aggregateNutrition(items);
      const m = metricsByDate.get(d);
      const ma = movingMap.get(d);

      return {
        date: d.slice(5), // MM-DD
        fullDate: d,
        calories: nut.calories > 0 ? nut.calories : undefined,
        calorieTarget: nutritionTargets.calories,
        protein: nut.protein > 0 ? nut.protein : undefined,
        proteinTarget: nutritionTargets.protein,
        carbs: nut.carbs > 0 ? nut.carbs : undefined,
        fat: nut.fat > 0 ? nut.fat : undefined,
        weight: m?.weightKg,
        movingAvg7: ma?.movingAvg7,
        water: m?.waterMl,
      };
    });
  }, [activeDate, allMetrics, mealsByDate, metricsByDate, nutritionTargets]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Header & Tab Toggle */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Personal Fitness Analytics
            </span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-xs font-semibold text-slate-500">
              Long-term Recomposition
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            Progress & Performance
          </h2>
        </div>

        {/* Tab Switcher & User Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <UserSwitcher variant="compact" />

          <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl text-xs font-bold">
            <button
              onClick={() => setActiveTab('WEEKLY')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'WEEKLY'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Weekly Analysis
          </button>
          <button
            onClick={() => setActiveTab('MONTHLY')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'MONTHLY'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Monthly Report
          </button>
          <button
            onClick={() => setActiveTab('CHARTS')}
            className={`px-3.5 py-2 rounded-xl transition-all ${
              activeTab === 'CHARTS'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Trend Charts
          </button>
        </div>
      </div>
    </div>

      {/* ======================================================== */}
      {/* 1. WEEKLY ANALYSIS TAB */}
      {/* ======================================================== */}
      {activeTab === 'WEEKLY' && (
        <div className="space-y-5">
          {/* Weekly Averages Banner */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-slate-100">
                Past 7-Day Averages
              </h3>
              <span className="text-xs font-semibold text-slate-500">
                Logged on {weeklyData.daysLogged}/7 days
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-2xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200/50 dark:border-orange-900/40">
                <span className="text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400">Avg Calories</span>
                <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                  {weeklyData.avgCal} <span className="text-xs font-normal text-slate-500">kcal</span>
                </div>
                <span className="text-[11px] text-slate-500">Target: {nutritionTargets.calories}</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-900/40">
                <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">Avg Protein</span>
                <div className="text-xl font-extrabold text-blue-700 dark:text-blue-300 mt-1">
                  {weeklyData.avgProt}g
                </div>
                <span className="text-[11px] text-slate-500">Target: {nutritionTargets.protein}g</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/50 dark:border-amber-900/40">
                <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">Avg Carbs</span>
                <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                  {weeklyData.avgCarbs}g
                </div>
                <span className="text-[11px] text-slate-500">Target: {nutritionTargets.carbs}g</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200/50 dark:border-purple-900/40">
                <span className="text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400">Avg Fat</span>
                <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
                  {weeklyData.avgFat}g
                </div>
                <span className="text-[11px] text-slate-500">Target: {nutritionTargets.fat}g</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-900/40">
                <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">Adherence</span>
                <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">
                  {weeklyData.proteinAdherence}%
                </div>
                <span className="text-[11px] text-slate-500">{weeklyData.weeklyWorkouts} Workouts</span>
              </div>
            </div>

            {/* Observations Box */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Sparkles className="w-4 h-4 text-blue-500" />
                <span>Weekly Behavioral Observations</span>
              </div>
              <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1 pl-5 list-disc">
                {weeklyData.daysLogged === 0 ? (
                  <li>No logs entered in the past 7 days yet. Start by logging today's breakfast!</li>
                ) : (
                  <>
                    <li>
                      Protein intake was met or near-target on{' '}
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {Math.round((weeklyData.proteinAdherence / 100) * 7)} of 7 days
                      </span>.
                    </li>
                    {weeklyData.avgCal < nutritionTargets.calories ? (
                      <li>You maintained a weekly calorie deficit averaging {nutritionTargets.calories - weeklyData.avgCal} kcal/day below target.</li>
                    ) : (
                      <li>Average calorie intake was around or slightly above target ({weeklyData.avgCal} kcal).</li>
                    )}
                    {weeklyData.bestDay && (
                      <li>
                        Highest protein intake was on{' '}
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {formatDisplayDate(weeklyData.bestDay.date)} ({weeklyData.bestDay.protein}g P)
                        </span>.
                      </li>
                    )}
                    <li>
                      Completed{' '}
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {weeklyData.weeklyWorkouts} training sessions
                      </span>{' '}
                      this week.
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>

          {/* Quick Chart in Weekly View */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
            <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">
              7-Day Protein & Calorie Intake
            </h4>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData.slice(-7)}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      borderRadius: 12,
                      border: 'none',
                      color: '#fff',
                    }}
                  />
                  <Bar dataKey="protein" fill="#3b82f6" name="Protein (g)" radius={[6, 6, 0, 0]} />
                  <ReferenceLine y={nutritionTargets.protein} stroke="#f97316" strokeDasharray="3 3" label="Target" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. MONTHLY REPORT TAB (Section 75 Spec) */}
      {/* ======================================================== */}
      {activeTab === 'MONTHLY' && (
        <div className="space-y-5">
          {/* Month Selector Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Monthly Review
                </span>
                <h3 className="text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  {monthlyReport.monthName.toUpperCase()}
                </h3>
              </div>

              {/* Month Picker dropdown */}
              <div className="flex items-center gap-2">
                <select
                  value={selectedMonthIndex}
                  onChange={(e) => setSelectedMonthIndex(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  {[
                    'January', 'February', 'March', 'April', 'May', 'June',
                    'July', 'August', 'September', 'October', 'November', 'December',
                  ].map((name, idx) => (
                    <option key={name} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  {[2025, 2026, 2027].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* BODY RECOMPOSITION Highlight */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Weight Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/10 via-indigo-500/10 to-transparent border border-blue-200/60 dark:border-blue-900/40 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-blue-600 dark:text-blue-400">
                  <span className="flex items-center gap-1">
                    <Scale className="w-3.5 h-3.5" />
                    Weight Trajectory
                  </span>
                  <span>
                    {monthlyReport.weightChange <= 0 ? (
                      <TrendingDown className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <TrendingUp className="w-4 h-4 text-orange-500" />
                    )}
                  </span>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                  {monthlyReport.startWeight} → {monthlyReport.currentWeight} <span className="text-sm font-normal text-slate-500">kg</span>
                </div>
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Net Change: {monthlyReport.weightChange > 0 ? `+${monthlyReport.weightChange}` : monthlyReport.weightChange} kg
                </div>
              </div>

              {/* Nutrition Adherence */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 space-y-1">
                <div className="text-xs font-bold text-slate-500 uppercase">Average Nutrition</div>
                <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                  {monthlyReport.avgCal} <span className="text-sm font-normal text-slate-500">kcal</span>
                </div>
                <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {monthlyReport.avgProt}g Protein / day ({monthlyReport.proteinAdherence}% adherence)
                </div>
              </div>

              {/* Workouts & Logging */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/60 space-y-1">
                <div className="text-xs font-bold text-slate-500 uppercase">Training Consistency</div>
                <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                  {monthlyReport.workoutsCount} <span className="text-sm font-normal text-slate-500">workouts</span>
                </div>
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Logged food on {monthlyReport.daysLogged} / {monthlyReport.totalDays} days
                </div>
              </div>
            </div>

            {/* WHAT'S WORKING & WHAT TO IMPROVE */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {/* What's Working */}
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/60 dark:border-emerald-900/40 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>WHAT'S WORKING</span>
                </div>
                <ul className="text-xs text-emerald-950 dark:text-emerald-200 space-y-1.5 pl-5 list-disc">
                  {monthlyReport.whatsWorking.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>

              {/* What to Improve */}
              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/60 dark:border-amber-900/40 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>WHAT TO IMPROVE</span>
                </div>
                <ul className="text-xs text-amber-950 dark:text-amber-200 space-y-1.5 pl-5 list-disc">
                  {monthlyReport.whatToImprove.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. TREND CHARTS TAB */}
      {/* ======================================================== */}
      {activeTab === 'CHARTS' && (
        <div className="space-y-6">
          {/* Chart 1: Weight & 7-Day Moving Average */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
            <div>
              <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">
                Body Weight & 7-Day Moving Average (kg)
              </h4>
              <p className="text-xs text-slate-500">
                Smooths out water retention fluctuations to show true body composition trend.
              </p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="date" />
                  <YAxis domain={['dataMin - 1', 'dataMax + 1']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      borderRadius: 12,
                      border: 'none',
                      color: '#fff',
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    stroke="#94a3b8"
                    strokeWidth={1.5}
                    dot={{ r: 3 }}
                    name="Daily Scale Weight"
                  />
                  <Line
                    type="monotone"
                    dataKey="movingAvg7"
                    stroke="#3b82f6"
                    strokeWidth={3}
                    dot={false}
                    name="7-Day Moving Average"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Calories vs Target */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
            <div>
              <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">
                Daily Calorie Intake vs Target
              </h4>
              <p className="text-xs text-slate-500">
                Orange dashed line represents your configured maintenance / deficit calorie target.
              </p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      borderRadius: 12,
                      border: 'none',
                      color: '#fff',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="calories"
                    stroke="#f97316"
                    fill="#ffedd5"
                    fillOpacity={0.4}
                    name="Calories Consumed"
                  />
                  <ReferenceLine
                    y={nutritionTargets.calories}
                    stroke="#ea580c"
                    strokeDasharray="4 4"
                    label="Calorie Target"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Protein vs Target */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
            <div>
              <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">
                Daily Protein Intake vs Target (g)
              </h4>
              <p className="text-xs text-slate-500">
                Critical metric for muscle protein synthesis and lean tissue retention.
              </p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      borderRadius: 12,
                      border: 'none',
                      color: '#fff',
                    }}
                  />
                  <Bar dataKey="protein" fill="#3b82f6" radius={[6, 6, 0, 0]} name="Protein (g)" />
                  <ReferenceLine
                    y={nutritionTargets.protein}
                    stroke="#2563eb"
                    strokeDasharray="4 4"
                    label="Target"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
