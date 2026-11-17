import React from 'react';
import { useApp } from '../../context/AppContext';
import { formatDisplayDate, getAdjacentDate, getTodayDateString, getDayOfWeekFromDate } from '../../utils/dateUtils';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Flame, Dumbbell, Droplets, Sun, Moon, Plus, Sparkles, Scale, Bookmark } from 'lucide-react';
import { UserSwitcher } from './UserSwitcher';
import { SyncStatusBadge } from './SyncStatusBadge';

export const Navbar: React.FC = () => {
  const {
    activeDate,
    setActiveDate,
    theme,
    setTheme,
    streaks,
    openAddFoodModal,
    openLogWeightModal,
    openTemplatesModal,
    setActiveTab,
  } = useApp();

  const isToday = activeDate === getTodayDateString();
  const dayOfWeek = getDayOfWeekFromDate(activeDate);

  const handlePrevDay = () => setActiveDate(getAdjacentDate(activeDate, -1));
  const handleNextDay = () => setActiveDate(getAdjacentDate(activeDate, 1));
  const handleJumpToday = () => setActiveDate(getTodayDateString());

  return (
    <header className="sticky top-0 z-30 w-full border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 lg:px-8 py-2.5">
      <div className="flex items-center justify-between gap-4 max-w-7xl mx-auto">
        {/* Left: Brand / Logo */}
        <div className="flex items-center gap-3">
          <div
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-slate-900 via-slate-800 to-slate-600 dark:from-white dark:via-slate-100 dark:to-slate-300 bg-clip-text text-transparent">
                  HealthForge
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 uppercase tracking-wide">
                  Hostel OS
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
                Nutrition & Body Recomposition
              </p>
            </div>
          </div>
        </div>

        {/* Center: Date Navigation */}
        <div className="flex items-center gap-1 sm:gap-2 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/80 dark:border-slate-700/60">
          <button
            onClick={handlePrevDay}
            title="Previous Day"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 px-2 sm:px-3 text-sm font-semibold text-slate-800 dark:text-slate-100 select-none">
            <CalendarIcon className="w-3.5 h-3.5 text-blue-500 hidden sm:block" />
            <span>{formatDisplayDate(activeDate)}</span>
            <span className="text-[11px] font-normal uppercase text-slate-500 dark:text-slate-400">
              ({dayOfWeek.slice(0, 3)})
            </span>
          </div>

          <button
            onClick={handleNextDay}
            title="Next Day"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {!isToday && (
            <button
              onClick={handleJumpToday}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline px-2 py-1 rounded bg-blue-50 dark:bg-blue-950/60 transition-colors"
            >
              Today
            </button>
          )}
        </div>

        {/* Right: Streaks, Sync Status, Theme, Quick Add */}
        <div className="flex items-center gap-2">
          {/* Streaks pill */}
          <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-xs font-semibold">
            <div
              className="flex items-center gap-1 text-amber-500"
              title={`${streaks.loggingStreak} day food log streak`}
            >
              <Flame className="w-3.5 h-3.5 fill-amber-500" />
              <span>{streaks.loggingStreak}d</span>
            </div>
            <div className="h-3 w-px bg-slate-300 dark:bg-slate-700" />
            <div
              className="flex items-center gap-1 text-blue-500"
              title={`${streaks.waterStreak} day water target streak`}
            >
              <Droplets className="w-3.5 h-3.5" />
              <span>{streaks.waterStreak}d</span>
            </div>
            <div className="h-3 w-px bg-slate-300 dark:bg-slate-700" />
            <div
              className="flex items-center gap-1 text-emerald-500"
              title={`${streaks.workoutStreak} workouts this week`}
            >
              <Dumbbell className="w-3.5 h-3.5" />
              <span>{streaks.workoutStreak}/wk</span>
            </div>
          </div>

          {/* Real-time Mac ↔ Android Sync Badge */}
          <SyncStatusBadge />

          {/* Multi-User Switcher (Vaibhav / Manav) */}
          <UserSwitcher variant="compact" />

          {/* Theme toggle */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title="Toggle theme"
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>

          {/* Fast Quick Add Buttons */}
          <button
            onClick={() => openTemplatesModal()}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 active:scale-95 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-indigo-800 transition-all"
            title="Open Saved Meal Templates & Combos"
          >
            <Bookmark className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden sm:inline">Templates</span>
          </button>

          <button
            onClick={() => openLogWeightModal()}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 active:scale-95 text-slate-700 dark:text-slate-200 text-xs font-bold border border-slate-200 dark:border-slate-700 transition-all"
            title="Log body weight & measurements"
          >
            <Scale className="w-3.5 h-3.5 text-blue-500" />
            <span className="hidden sm:inline">Log Weight</span>
          </button>

          <button
            onClick={() => openAddFoodModal('LUNCH')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
            <span className="hidden sm:inline">Log Food</span>
          </button>
        </div>
      </div>
    </header>
  );
};
