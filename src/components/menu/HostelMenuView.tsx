import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { WEEKLY_HOSTEL_MENU, HostelDayMenu, HostelMealPlan, HOSTEL_MENU_DISCLAIMER } from '../../data/hostelMenu';
import { getDayOfWeekFromDate } from '../../utils/dateUtils';
import { BatchLogMealModal } from './BatchLogMealModal';
import { MenuRankingsModal } from './MenuRankingsModal';
import { MealType } from '../../types/nutrition';
import {
  CalendarDays,
  Utensils,
  Award,
  Sparkles,
  ChevronRight,
  Clock,
  Plus,
} from 'lucide-react';

export const HostelMenuView: React.FC = () => {
  const { activeDate, allFoods } = useApp();
  const currentDayOfWeek = getDayOfWeekFromDate(activeDate);

  const [selectedDay, setSelectedDay] = useState<string>(currentDayOfWeek);
  const [batchModalMeal, setBatchModalMeal] = useState<{
    mealType: MealType;
    title: string;
    foodIds: string[];
  } | null>(null);

  const [rankingsOpen, setRankingsOpen] = useState(false);

  const activeDayMenu =
    WEEKLY_HOSTEL_MENU.find((m) => m.day === selectedDay) || WEEKLY_HOSTEL_MENU[0];

  const getFood = (id: string) => allFoods.find((f) => f.id === id);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Header with Title & Rankings Button */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Hostel Food Compass
            </span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-xs font-semibold text-slate-500">
              Actual Weekly Mess Schedule
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            Weekly Hostel Menu
          </h2>
        </div>

        <button
          onClick={() => setRankingsOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
        >
          <Award className="w-4 h-4" />
          <span>Hostel Nutrition Rankings</span>
        </button>
      </div>

      {/* Weekday Selector Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {WEEKLY_HOSTEL_MENU.map((m) => {
          const isSelected = selectedDay === m.day;
          const isCurrentToday = currentDayOfWeek === m.day;

          return (
            <button
              key={m.day}
              onClick={() => setSelectedDay(m.day)}
              className={`flex flex-col items-center py-2.5 px-4 rounded-2xl shrink-0 transition-all font-bold text-xs ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 scale-105'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800'
              }`}
            >
              <span>{m.day.slice(0, 3)}</span>
              {isCurrentToday && (
                <span
                  className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded-full uppercase mt-1 ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                  }`}
                >
                  Today
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Meals in Selected Day */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {activeDayMenu.meals.map((meal) => {
          const mainFoods = meal.foodIds.map(getFood).filter((f) => !!f);
          const sidesFoods = (meal.sidesFoodIds || []).map(getFood).filter((f) => !!f);

          return (
            <div
              key={meal.mealType}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 flex flex-col justify-between space-y-4 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      {meal.mealType}
                    </span>
                    <h3 className="font-extrabold text-lg text-slate-900 dark:text-slate-100">
                      {meal.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{meal.timeRange}</span>
                  </div>
                </div>

                {/* Main Foods List */}
                <div className="mt-3.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Main Items
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {mainFoods.map((f) => f && (
                      <span
                        key={f.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold ${
                          f.dietType === 'NON-VEG'
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200/60 dark:border-rose-900/40'
                            : f.dietType === 'EGG'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200/60 dark:border-amber-900/40'
                            : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            f.dietType === 'NON-VEG'
                              ? 'bg-rose-500'
                              : f.dietType === 'EGG'
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                        />
                        <span>{f.name}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Sides / Condiments if present */}
                {sidesFoods.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Sides & Condiments
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {sidesFoods.map((s) => s && (
                        <span
                          key={s.id}
                          className="px-2 py-0.5 rounded-lg text-[11px] bg-slate-50 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 border border-slate-200/60 dark:border-slate-700/50"
                        >
                          {s.name.split('(')[0].trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {meal.notes && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-2 bg-amber-50 dark:bg-amber-950/30 p-2 rounded-xl">
                    ⚠️ {meal.notes}
                  </p>
                )}
              </div>

              {/* Log Button */}
              <button
                onClick={() =>
                  setBatchModalMeal({
                    mealType: meal.mealType,
                    title: `${selectedDay} ${meal.mealType.charAt(0) + meal.mealType.slice(1).toLowerCase()}`,
                    foodIds: [...meal.foodIds, ...(meal.sidesFoodIds || [])],
                  })
                }
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2"
              >
                <Utensils className="w-3.5 h-3.5" />
                <span>Log This Meal</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Menu Notice / Disclaimer */}
      <div className="text-center py-2 px-4 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
        ℹ️ <span>{HOSTEL_MENU_DISCLAIMER}</span>
      </div>

      {/* Batch Log Modal */}
      {batchModalMeal && (
        <BatchLogMealModal
          isOpen={!!batchModalMeal}
          onClose={() => setBatchModalMeal(null)}
          mealType={batchModalMeal.mealType}
          title={batchModalMeal.title}
          foodIds={batchModalMeal.foodIds}
        />
      )}

      {/* Rankings Modal */}
      {rankingsOpen && (
        <MenuRankingsModal
          isOpen={rankingsOpen}
          onClose={() => setRankingsOpen(false)}
          foods={allFoods}
        />
      )}
    </div>
  );
};
