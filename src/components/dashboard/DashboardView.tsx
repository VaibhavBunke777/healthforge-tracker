import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { aggregateNutrition, calculateDailyScore, calculateFoodNutrition } from '../../utils/nutritionMath';
import { generateSmartPlateCombos, SmartPlateCombo } from '../../utils/plateSolver';
import { getGreeting, formatDisplayDate, getDayOfWeekFromDate } from '../../utils/dateUtils';
import { WEEKLY_HOSTEL_MENU } from '../../data/hostelMenu';
import { FoodItem, MealType, MealTemplate } from '../../types/nutrition';
import {
  Flame,
  Dna,
  Wheat,
  Droplet,
  Droplets,
  Scale,
  Sparkles,
  Plus,
  ArrowRight,
  Utensils,
  Award,
  Bookmark,
  Layers,
  Check,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const DashboardView: React.FC = () => {
  const {
    activeDate,
    userProfile,
    nutritionTargets,
    currentDayMealLogs,
    currentDayMetrics,
    updateDailyWater,
    allFoods,
    mealTemplates,
    logMealTemplate,
    addFoodLog,
    addFoodLogsBatch,
    settings,
    openAddFoodModal,
    openLogWeightModal,
    openTemplatesModal,
    setActiveTab,
  } = useApp();

  const [dashboardToast, setDashboardToast] = useState<string>('');

  const greeting = getGreeting();
  const dayTotals = aggregateNutrition(currentDayMealLogs);
  const currentDayName = getDayOfWeekFromDate(activeDate);

  // Targets & Remainders
  const calTarget = nutritionTargets.calories || 2200;
  const protTarget = nutritionTargets.protein || 140;
  const carbTarget = nutritionTargets.carbs || 250;
  const fatTarget = nutritionTargets.fat || 70;
  const waterTarget = nutritionTargets.waterMl || 3000;

  const calRemaining = Math.max(0, calTarget - dayTotals.calories);
  const protRemaining = Math.max(0, Number((protTarget - dayTotals.protein).toFixed(1)));

  const calPct = Math.min(150, Math.round((dayTotals.calories / calTarget) * 100));
  const protPct = Math.min(150, Math.round((dayTotals.protein / protTarget) * 100));
  const carbPct = Math.min(150, Math.round((dayTotals.carbs / carbTarget) * 100));
  const fatPct = Math.min(150, Math.round((dayTotals.fat / fatTarget) * 100));
  const waterPct = Math.min(150, Math.round(((currentDayMetrics?.waterMl || 0) / waterTarget) * 100));

  // Current Meal Type by time of day
  const currentMealType: MealType = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 11) return 'BREAKFAST';
    if (hour < 15) return 'LUNCH';
    if (hour < 19) return 'TIFFIN';
    return 'DINNER';
  }, []);

  // Top Smart Plate Combo for Dashboard preview (Single ultra-optimized hostel meal)
  const topSmartCombos = useMemo(() => {
    return generateSmartPlateCombos({
      allFoods,
      dayOfWeek: currentDayName,
      mealType: currentMealType,
      targetCalories: calRemaining > 150 ? Math.min(800, calRemaining) : 600,
      targetProtein: protRemaining > 10 ? Math.min(60, protRemaining) : 40,
      dietFilter: 'ALL',
      includeStaples: true,
      calibration: settings.servingCalibration,
      avoidOilyMaidaSweet: settings.cleanEatingMode ?? true,
    });
  }, [allFoods, currentDayName, currentMealType, calRemaining, protRemaining, settings.servingCalibration, settings.cleanEatingMode]);

  // Today's hostel menu
  const todayHostelDay = WEEKLY_HOSTEL_MENU.find((m) => m.day === currentDayName) || WEEKLY_HOSTEL_MENU[0];

  // Quick Add items
  const quickAddFoodsList = useMemo(() => {
    return (settings.quickAddFoods || [])
      .map((id) => allFoods.find((f) => f.id === id))
      .filter((f): f is FoodItem => !!f);
  }, [settings.quickAddFoods, allFoods]);

  // Daily Nutrition Score (Section 13)
  const uniqueCategories = useMemo(() => {
    const cats = new Set(currentDayMealLogs.map((m) => {
      const food = allFoods.find((f) => f.id === m.foodId);
      return food?.foodQualityCategory || 'Other';
    }));
    return cats.size;
  }, [currentDayMealLogs, allFoods]);

  const dailyScoreData = useMemo(() => {
    return calculateDailyScore(dayTotals, nutritionTargets, currentDayMetrics?.waterMl || 0, uniqueCategories);
  }, [dayTotals, nutritionTargets, currentDayMetrics, uniqueCategories]);

  // Quick Add handler
  const handleQuickAdd = async (food: FoodItem) => {
    const nut = calculateFoodNutrition(
      food,
      food.defaultServing.amount,
      food.defaultServing.unit,
      'Normal',
      undefined,
      settings.servingCalibration
    );

    await addFoodLog({
      foodId: food.id,
      foodName: food.name,
      dietType: food.dietType,
      mealType: currentMealType,
      quantity: food.defaultServing.amount,
      unit: food.defaultServing.unit,
      grams: food.defaultServing.grams,
      nutrition: nut,
      loggedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  };

  const handleLogDashboardCombo = async (combo: SmartPlateCombo) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const res = await addFoodLogsBatch(
      combo.items.map((it) => ({
        foodId: it.food.id,
        foodName: it.food.name,
        dietType: it.food.dietType,
        mealType: currentMealType,
        quantity: it.quantity,
        unit: it.unit,
        grams: it.grams,
        oilLevel: 'Normal' as const,
        nutrition: it.nutrition,
        loggedAt: nowTime,
      }))
    );
    confetti({ particleCount: 70, spread: 55, origin: { y: 0.65 } });
    setDashboardToast(`Logged "${combo.name}" (${res.count} items • ${res.calories} kcal • ${res.protein}g P)! 🚀`);
    setTimeout(() => setDashboardToast(''), 4500);
  };

  const handleLogDashboardTemplate = async (tpl: MealTemplate) => {
    const res = await logMealTemplate(tpl, tpl.defaultMealType, 1);
    confetti({ particleCount: 65, spread: 55, origin: { y: 0.65 } });
    setDashboardToast(`Logged template "${tpl.name}" (${res.count} items • ${res.calories} kcal • ${res.protein}g P)! ✨`);
    setTimeout(() => setDashboardToast(''), 4500);
  };

  const handleAddWater = (ml: number) => {
    const current = currentDayMetrics?.waterMl || 0;
    updateDailyWater(current + ml);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* 1. Header Greeting & Date */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Hostel Dashboard
            </span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-xs font-semibold text-slate-500">
              {formatDisplayDate(activeDate)}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            {greeting}, {userProfile.name.split(' ')[0] || 'Fitness Pioneer'} 👋
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Goal: <span className="font-bold text-slate-700 dark:text-slate-300 capitalize">{userProfile.goalType.replace('_', ' ').toLowerCase()}</span> • Tracking nutrition and body recomposition.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => openTemplatesModal(currentMealType)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-indigo-500/20 transition-all"
          >
            <Bookmark className="w-4 h-4" />
            <span>Meal Templates ({mealTemplates.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('suggestions')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition-all"
          >
            <Layers className="w-4 h-4" />
            <span>Smart Plate Solver</span>
          </button>

          <button
            onClick={() => setActiveTab('diary')}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all"
          >
            <Utensils className="w-4 h-4" />
            <span>Open Food Diary</span>
          </button>
        </div>
      </div>

      {dashboardToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2 animate-fadeIn">
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            {dashboardToast}
          </span>
          <button onClick={() => setDashboardToast('')} className="text-[10px] underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 2. Top Metric Cards (Calories, Protein, Carbs, Fat, Water, Weight) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Calories Card */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-orange-600 dark:text-orange-400">
            <span className="flex items-center gap-1">
              <Flame className="w-4 h-4" />
              Calories
            </span>
            <span>{calPct}%</span>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100">
              {dayTotals.calories}
            </div>
            <div className="text-[11px] text-slate-400 font-medium">
              / {calTarget} kcal
            </div>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-orange-500 h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, calPct)}%` }}
            />
          </div>
        </div>

        {/* Protein Priority Card (High Emphasis) */}
        <div className="p-4 rounded-3xl bg-blue-500/10 border border-blue-500/30 dark:border-blue-500/20 shadow-sm space-y-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-extrabold text-blue-600 dark:text-blue-400">
            <span className="flex items-center gap-1">
              <Dna className="w-4 h-4" />
              Protein
            </span>
            <span>{protPct}%</span>
          </div>
          <div>
            <div className="text-2xl font-black text-blue-700 dark:text-blue-300">
              {dayTotals.protein}g
            </div>
            <div className="text-[11px] text-blue-600/80 dark:text-blue-400/80 font-medium">
              / {protTarget}g target
            </div>
          </div>
          <div className="w-full bg-blue-200 dark:bg-blue-950 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-blue-600 h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, protPct)}%` }}
            />
          </div>
        </div>

        {/* Carbs Card */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
            <span className="flex items-center gap-1">
              <Wheat className="w-4 h-4" />
              Carbs
            </span>
            <span>{carbPct}%</span>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100">
              {dayTotals.carbs}g
            </div>
            <div className="text-[11px] text-slate-400 font-medium">
              / {carbTarget}g
            </div>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-amber-500 h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, carbPct)}%` }}
            />
          </div>
        </div>

        {/* Fat Card */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-purple-600 dark:text-purple-400">
            <span className="flex items-center gap-1">
              <Droplet className="w-4 h-4" />
              Fat
            </span>
            <span>{fatPct}%</span>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100">
              {dayTotals.fat}g
            </div>
            <div className="text-[11px] text-slate-400 font-medium">
              / {fatTarget}g
            </div>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-purple-500 h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, fatPct)}%` }}
            />
          </div>
        </div>

        {/* Water Card */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-bold text-cyan-600 dark:text-cyan-400">
            <span className="flex items-center gap-1">
              <Droplets className="w-4 h-4" />
              Water
            </span>
            <span>{waterPct}%</span>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100">
              {((currentDayMetrics?.waterMl || 0) / 1000).toFixed(1)} <span className="text-sm font-normal text-slate-500">L</span>
            </div>
            <div className="text-[11px] text-slate-400 font-medium">
              / {(waterTarget / 1000).toFixed(1)} L
            </div>
          </div>
          <div className="flex items-center gap-1 pt-1">
            <button
              onClick={() => handleAddWater(250)}
              className="px-1.5 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 text-[10px] font-bold hover:bg-cyan-100"
            >
              +250ml
            </button>
            <button
              onClick={() => handleAddWater(500)}
              className="px-1.5 py-0.5 rounded-md bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 text-[10px] font-bold hover:bg-cyan-100"
            >
              +500ml
            </button>
          </div>
        </div>

        {/* Body Weight Card */}
        <div
          onClick={() => setActiveTab('body')}
          className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2 flex flex-col justify-between cursor-pointer hover:border-blue-400 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="flex items-center gap-1">
              <Scale className="w-4 h-4 text-emerald-500" />
              Weight
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                openLogWeightModal();
              }}
              className="text-[10px] text-blue-600 dark:text-blue-400 font-bold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
            >
              + Log
            </button>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-slate-100">
              {currentDayMetrics?.weightKg || userProfile.weightKg} <span className="text-sm font-normal text-slate-500">kg</span>
            </div>
            <div className="text-[11px] text-slate-400 font-medium">
              {currentDayMetrics?.waistInches ? `${currentDayMetrics.waistInches}" waist` : 'Tap to log'}
            </div>
          </div>
          <div className="text-[10px] text-slate-400 font-semibold flex items-center justify-between">
            <span>Recomp Hub →</span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                openLogWeightModal();
              }}
              className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
            >
              Log Scale Weight
            </button>
          </div>
        </div>
      </div>

      {/* 3. Ultra-Optimized Mess Meal & 1-Tap Meal Templates Hub */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border-2 border-blue-500/30 dark:border-blue-500/30 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-600 text-white">
                Ultra-Optimized
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                🌿 Zero Oil • No Thepla/Puri/Paratha • Zero Maida • Zero Sugar
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
              Optimized Meal for {currentDayName} ({currentMealType.charAt(0) + currentMealType.slice(1).toLowerCase()})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Strictly Avoids Oily, Fatty, Maida & Sweet Foods • Max Protein • Hard ≤ 800 kcal Barrier • Zero Whey
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => openTemplatesModal(currentMealType)}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-indigo-800 transition-all flex items-center gap-1.5"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>All Templates ({mealTemplates.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('suggestions')}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1"
            >
              <span>Fine-Tune Portions</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Single Ultra-Optimized Meal Card */}
        {topSmartCombos.map((combo) => (
          <div
            key={combo.id}
            className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-blue-50/20 dark:from-slate-800/60 dark:to-blue-950/20 border border-slate-200/80 dark:border-slate-700/70 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  {combo.tags.map((t) => (
                    <span
                      key={t}
                      className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <h4 className="font-black text-base sm:text-lg text-slate-900 dark:text-slate-100">
                  {combo.name}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {combo.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                  {combo.matchScore}% Match
                </span>
              </div>
            </div>

            {/* Macro Summary Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200/60 dark:border-slate-700/60">
              <div className="text-center">
                <div className="text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400">
                  Calories (≤ 800)
                </div>
                <div className="text-base font-black text-slate-900 dark:text-slate-100">
                  {combo.totalNutrition.calories} <span className="text-xs font-normal text-slate-400">kcal</span>
                </div>
              </div>
              <div className="text-center">
                <div className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">
                  Max Protein
                </div>
                <div className="text-base font-black text-blue-600 dark:text-blue-400">
                  {combo.totalNutrition.protein}g
                </div>
              </div>
              <div className="text-center">
                <div className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
                  Min Carbs
                </div>
                <div className="text-base font-black text-slate-800 dark:text-slate-200">
                  {combo.totalNutrition.carbs}g
                </div>
              </div>
              <div className="text-center">
                <div className="text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400">
                  Min Fat
                </div>
                <div className="text-base font-black text-slate-800 dark:text-slate-200">
                  {combo.totalNutrition.fat}g
                </div>
              </div>
            </div>

            {/* Items Breakdown */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">
                Optimized Plate Items ({combo.items.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {combo.items.map((it, idx) => (
                  <div
                    key={`${combo.id}_${idx}`}
                    className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          it.food.dietType === 'VEG'
                            ? 'bg-emerald-500'
                            : it.food.dietType === 'EGG'
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {it.food.name}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {it.role} • ~{it.grams}g
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-black text-slate-900 dark:text-slate-100">
                        {it.quantity} {it.unit}
                      </div>
                      <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                        {it.nutrition.protein}g P • {it.nutrition.calories} cal
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Rationale & 1-Tap Log Button */}
            <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xl">
                💡 <span className="font-semibold text-slate-700 dark:text-slate-300">Why this works:</span>{' '}
                {combo.whyItWorks}
              </p>
              <button
                onClick={() => handleLogDashboardCombo(combo)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Log Entire Meal to {currentMealType.charAt(0) + currentMealType.slice(1).toLowerCase()}</span>
              </button>
            </div>
          </div>
        ))}

        {/* 1-Tap Saved Meal Templates Row */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-extrabold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5" />
              <span>1-Tap Saved Meal Templates</span>
            </span>
            <button
              onClick={() => openTemplatesModal(currentMealType)}
              className="text-[11px] font-bold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              + Create / Edit Templates →
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {mealTemplates.map((tpl) => (
              <button
                key={tpl.id}
                onClick={() => handleLogDashboardTemplate(tpl)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200/60 dark:border-indigo-800/50 text-xs font-bold text-slate-800 dark:text-slate-200 shrink-0 transition-all hover:scale-105 active:scale-95"
              >
                <Plus className="w-3 h-3 text-indigo-600 dark:text-indigo-400 stroke-[3]" />
                <span>{tpl.name}</span>
                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-lg bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400">
                  {tpl.totalNutrition.calories} cal • {tpl.totalNutrition.protein}g P
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Quick Add 1-Tap Row (Section 30, 43) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-500" />
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
              1-Tap Quick Add Foods
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-medium">Instant single-item logging</span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {quickAddFoodsList.map((f) => (
            <button
              key={f.id}
              onClick={() => handleQuickAdd(f)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 border border-slate-200/60 dark:border-slate-700/60 text-xs font-bold text-slate-800 dark:text-slate-200 shrink-0 transition-all hover:scale-105 active:scale-95"
            >
              <Plus className="w-3 h-3 text-blue-600 dark:text-blue-400 stroke-[3]" />
              <span>
                {f.name.split('(')[0].trim()} ({f.defaultServing.amount} {f.defaultServing.unit})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 5. Today's Hostel Menu Schedule (Section 32, 43, 82) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Hostel Mess Schedule
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="text-xs font-semibold text-slate-500">
                {currentDayName}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
              Today's Menu ({currentDayName})
            </h3>
          </div>

          <button
            onClick={() => setActiveTab('menu')}
            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            <span>Full Week Menu</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 4 Meals Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {todayHostelDay.meals.map((meal) => {
            const foods = meal.foodIds
              .map((id) => allFoods.find((f) => f.id === id))
              .filter((f): f is FoodItem => !!f);

            return (
              <div
                key={meal.mealType}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/60 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200/60 dark:border-slate-700/60">
                    <span className="font-extrabold uppercase text-blue-600 dark:text-blue-400">
                      {meal.mealType}
                    </span>
                    <span className="text-[11px] text-slate-400">{meal.timeRange}</span>
                  </div>

                  <div className="space-y-1 mt-2.5">
                    {foods.slice(0, 5).map((f) => (
                      <div key={f.id} className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 truncate">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            f.dietType === 'VEG'
                              ? 'bg-emerald-500'
                              : f.dietType === 'EGG'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                        />
                        <span className="truncate">{f.name}</span>
                      </div>
                    ))}
                    {foods.length > 5 && (
                      <div className="text-[11px] text-slate-400 italic">
                        +{foods.length - 5} more items
                      </div>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => openAddFoodModal(meal.mealType)}
                  className="w-full py-1.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs font-bold border border-slate-200 dark:border-slate-700 transition-all flex items-center justify-center gap-1 shadow-sm"
                >
                  <Plus className="w-3 h-3 stroke-[3]" />
                  <span>Log {meal.mealType.charAt(0) + meal.mealType.slice(1).toLowerCase()}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. Daily Nutrition Score Card (Section 13) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-500" />
            <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
              Today's Daily Nutrition Score
            </h3>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Composite tracking score evaluating calorie adherence, protein consistency, dietary fiber, hydration, and food group diversity.
          </p>
          <div className="flex flex-wrap gap-2 pt-2 text-[11px] font-bold text-slate-600 dark:text-slate-400">
            <span>Calorie: {dailyScoreData.breakdown.calorieAdherence}/25</span>
            <span>•</span>
            <span>Protein: {dailyScoreData.breakdown.proteinAdherence}/30</span>
            <span>•</span>
            <span>Fiber: {dailyScoreData.breakdown.fiberAdherence}/15</span>
            <span>•</span>
            <span>Water: {dailyScoreData.breakdown.waterAdherence}/15</span>
            <span>•</span>
            <span>Diversity: {dailyScoreData.breakdown.varietyScore}/15</span>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="w-20 h-20 rounded-full border-4 border-emerald-500 flex flex-col items-center justify-center bg-emerald-50 dark:bg-emerald-950/30">
            <span className="text-2xl font-black text-emerald-600 dark:text-slate-100">
              {dailyScoreData.totalScore}
            </span>
            <span className="text-[10px] uppercase font-bold text-slate-400">/ 100</span>
          </div>
        </div>
      </div>
    </div>
  );
};
