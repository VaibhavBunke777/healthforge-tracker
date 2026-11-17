import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { db, DBMealLogItem, DBDailyMetric } from '../../database/db';
import { WorkoutLog } from '../../types/workout';
import { aggregateNutrition } from '../../utils/nutritionMath';
import { getTodayDateString, getDaysInMonth, formatDisplayDate } from '../../utils/dateUtils';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Flame, Droplets, Dumbbell, Award } from 'lucide-react';
import { UserSwitcher } from '../layout/UserSwitcher';

export const CalendarView: React.FC = () => {
  const { setActiveDate, setActiveTab, nutritionTargets, streaks, activeUser } = useApp();

  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  const [allMeals, setAllMeals] = useState<DBMealLogItem[]>([]);
  const [allMetrics, setAllMetrics] = useState<DBDailyMetric[]>([]);
  const [allWorkouts, setAllWorkouts] = useState<WorkoutLog[]>([]);

  useEffect(() => {
    const load = async () => {
      const [meals, metrics, workouts] = await Promise.all([
        db.mealLogs.toArray(),
        db.dailyMetrics.toArray(),
        db.workouts.toArray(),
      ]);
      const userMeals = meals.filter((m) => (m.userId || 'vaibhav') === activeUser);
      const userMetrics = metrics.filter((m) => (m.userId || (m.date.startsWith('manav_') ? 'manav' : 'vaibhav')) === activeUser);
      setAllMeals(userMeals);
      setAllMetrics(userMetrics);
      setAllWorkouts(workouts);
    };
    load();
  }, [activeUser]);

  const monthDates = useMemo(() => {
    return getDaysInMonth(currentYear, currentMonth);
  }, [currentYear, currentMonth]);

  const mealsByDate = useMemo(() => {
    const map = new Map<string, DBMealLogItem[]>();
    allMeals.forEach((m) => {
      if (!map.has(m.date)) map.set(m.date, []);
      map.get(m.date)!.push(m);
    });
    return map;
  }, [allMeals]);

  const metricsByDate = useMemo(() => {
    return new Map(allMetrics.map((m) => [m.date, m]));
  }, [allMetrics]);

  const workoutsByDate = useMemo(() => {
    const set = new Set<string>();
    allWorkouts.forEach((w) => set.add(w.date));
    return set;
  }, [allWorkouts]);

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const monthLabel = new Date(currentYear, currentMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handleDayClick = (dateStr: string) => {
    setActiveDate(dateStr);
    setActiveTab('diary');
  };

  // Day of week padding for start of month
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sunday

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Consistency Tracker
            </span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-xs font-semibold text-slate-500">
              Monthly Calendar Grid
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            Consistency & Streaks
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <UserSwitcher variant="compact" />

          {/* Month Navigation */}
          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1.5 rounded-2xl">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 rounded-xl hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-bold text-slate-800 dark:text-slate-100 select-none">
              {monthLabel}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 rounded-xl hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Streaks Banner Cards (Section 24) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-3xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
              Food Logging
            </span>
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
            {streaks.loggingStreak} <span className="text-xs font-semibold">days</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Consecutive daily logs
          </div>
        </div>

        <div className="p-4 rounded-3xl bg-blue-500/10 border border-blue-500/20 text-blue-900 dark:text-blue-200 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-blue-500" />
              Protein Target
            </span>
          </div>
          <div className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
            {streaks.proteinStreak} <span className="text-xs font-semibold">days</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Met target protein
          </div>
        </div>

        <div className="p-4 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-900 dark:text-emerald-200 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Dumbbell className="w-4 h-4 text-emerald-500" />
              Workouts (7d)
            </span>
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {streaks.workoutStreak} <span className="text-xs font-semibold">/ 7 days</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Active training days
          </div>
        </div>

        <div className="p-4 rounded-3xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-900 dark:text-cyan-200 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Droplets className="w-4 h-4 text-cyan-500" />
              Hydration
            </span>
          </div>
          <div className="text-2xl font-black text-cyan-600 dark:text-cyan-400 mt-1">
            {streaks.waterStreak} <span className="text-xs font-semibold">days</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Water target hit
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-extrabold uppercase text-slate-400 py-1">
          <div>Sun</div>
          <div>Mon</div>
          <div>Tue</div>
          <div>Wed</div>
          <div>Thu</div>
          <div>Fri</div>
          <div>Sat</div>
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {/* Empty padding slots */}
          {Array.from({ length: firstDayOfMonth }, (_, i) => (
            <div key={`empty_${i}`} className="min-h-[80px] rounded-2xl bg-slate-50/40 dark:bg-slate-850/20" />
          ))}

          {/* Month Day Slots */}
          {monthDates.map((dateStr) => {
            const dayNum = parseInt(dateStr.split('-')[2], 10);
            const items = mealsByDate.get(dateStr) || [];
            const hasMeals = items.length > 0;
            const nut = aggregateNutrition(items);
            const hasWorkout = workoutsByDate.has(dateStr);
            const isToday = dateStr === getTodayDateString();

            const isProteinHit = nut.protein >= nutritionTargets.protein * 0.9;
            const isCalHit = Math.abs(nut.calories - nutritionTargets.calories) <= nutritionTargets.calories * 0.15;

            return (
              <div
                key={dateStr}
                onClick={() => handleDayClick(dateStr)}
                className={`min-h-[80px] sm:min-h-[95px] p-2 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between hover:scale-[1.02] hover:shadow-md ${
                  isToday
                    ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20 ring-2 ring-blue-400/20'
                    : hasMeals
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40'
                    : 'border-slate-100 dark:border-slate-800/40 bg-transparent opacity-60'
                }`}
              >
                {/* Day Number + Badges */}
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold ${
                      isToday
                        ? 'w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {dayNum}
                  </span>

                  <div className="flex items-center gap-1">
                    {hasWorkout && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500" title="Workout logged" />
                    )}
                    {isProteinHit && (
                      <span className="w-2 h-2 rounded-full bg-blue-500" title="Protein target met" />
                    )}
                  </div>
                </div>

                {/* Nutrition numbers if logged */}
                {hasMeals ? (
                  <div className="space-y-0.5 text-[10px] sm:text-[11px] pt-1">
                    <div className="font-bold text-slate-800 dark:text-slate-200">
                      {nut.calories} kcal
                    </div>
                    <div className="font-extrabold text-blue-600 dark:text-blue-400">
                      {nut.protein}g P
                    </div>
                  </div>
                ) : (
                  <div className="text-[10px] text-slate-400 italic">No log</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
