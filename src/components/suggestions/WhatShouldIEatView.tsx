import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  aggregateNutrition,
  getProteinDensity,
  getFiberDensity,
  calculateFoodNutrition,
} from '../../utils/nutritionMath';
import {
  generateSmartPlateCombos,
  recalculateCombo,
  buildComboItem,
  comboToTemplateItems,
  SmartPlateCombo,
} from '../../utils/plateSolver';
import { getDayOfWeekFromDate } from '../../utils/dateUtils';
import { WEEKLY_HOSTEL_MENU } from '../../data/hostelMenu';
import { FoodItem, MealType } from '../../types/nutrition';
import {
  Sparkles,
  Utensils,
  Plus,
  Minus,
  Check,
  BookmarkPlus,
  Layers,
  SlidersHorizontal,
  Flame,
  Dna,
  RotateCcw,
} from 'lucide-react';
import confetti from 'canvas-confetti';

type SortOption = 'PROTEIN_DENSITY' | 'HIGHEST_PROTEIN' | 'LOWEST_CALORIES' | 'HIGHEST_FIBER' | 'LOWEST_FAT';
type SolverViewMode = 'SMART_COMBOS' | 'SINGLE_FOODS';

function getDefaultMealTypeByHour(): MealType {
  const hour = new Date().getHours();
  if (hour < 11) return 'BREAKFAST';
  if (hour < 15) return 'LUNCH';
  if (hour < 19) return 'TIFFIN';
  return 'DINNER';
}

export const WhatShouldIEatView: React.FC = () => {
  const {
    activeDate,
    currentDayMealLogs,
    nutritionTargets,
    allFoods,
    addFoodLog,
    addFoodLogsBatch,
    saveMealTemplate,
    settings,
  } = useApp();

  const dayTotals = aggregateNutrition(currentDayMealLogs);
  const remainingCalories = Math.max(0, nutritionTargets.calories - dayTotals.calories);
  const remainingProtein = Math.max(0, Number((nutritionTargets.protein - dayTotals.protein).toFixed(1)));
  const remainingCarbs = Math.max(0, Number((nutritionTargets.carbs - dayTotals.carbs).toFixed(1)));
  const remainingFat = Math.max(0, Number((nutritionTargets.fat - dayTotals.fat).toFixed(1)));

  const [viewMode, setViewMode] = useState<SolverViewMode>('SMART_COMBOS');
  const [scope, setScope] = useState<'TODAYS_MENU' | 'ALL_DATABASE'>('TODAYS_MENU');
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'EGG' | 'NON-VEG'>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('PROTEIN_DENSITY');
  const [selectedMealForLog, setSelectedMealForLog] = useState<MealType>(getDefaultMealTypeByHour);
  const [includeStaples, setIncludeStaples] = useState<boolean>(true);
  const [avoidOilyMaidaSweet, setAvoidOilyMaidaSweet] = useState<boolean>(settings.cleanEatingMode ?? true);

  // Target budget controls for Smart Plate Solver
  const [useCustomBudget, setUseCustomBudget] = useState<boolean>(false);
  const defaultMealCalBudget = useMemo(() => {
    if (remainingCalories <= 0) return 450;
    return Math.min(800, Math.max(250, remainingCalories));
  }, [remainingCalories]);
  const defaultMealProtBudget = useMemo(() => {
    if (remainingProtein <= 0) return 30;
    return Math.min(65, Math.max(20, Math.round(remainingProtein)));
  }, [remainingProtein]);

  const [customCalTarget, setCustomCalTarget] = useState<number>(defaultMealCalBudget);
  const [customProtTarget, setCustomProtTarget] = useState<number>(defaultMealProtBudget);

  const effectiveCalTarget = useCustomBudget ? customCalTarget : defaultMealCalBudget;
  const effectiveProtTarget = useCustomBudget ? customProtTarget : defaultMealProtBudget;

  const [feedbackToast, setFeedbackToast] = useState<string>('');

  const currentDayName = getDayOfWeekFromDate(activeDate);
  const todayHostelMenu = WEEKLY_HOSTEL_MENU.find((m) => m.day === currentDayName);

  // Generate base Smart Plate Combos
  const generatedCombos = useMemo(() => {
    return generateSmartPlateCombos({
      allFoods,
      dayOfWeek: currentDayName,
      mealType: selectedMealForLog,
      targetCalories: effectiveCalTarget,
      targetProtein: effectiveProtTarget,
      dietFilter,
      includeStaples,
      calibration: settings.servingCalibration,
      avoidOilyMaidaSweet,
    });
  }, [
    allFoods,
    currentDayName,
    selectedMealForLog,
    effectiveCalTarget,
    effectiveProtTarget,
    dietFilter,
    includeStaples,
    settings.servingCalibration,
    avoidOilyMaidaSweet,
  ]);

  // Interactive state for combos so user can tweak individual item quantities live
  const [interactiveCombos, setInteractiveCombos] = useState<SmartPlateCombo[]>(generatedCombos);

  useEffect(() => {
    setInteractiveCombos(generatedCombos);
  }, [generatedCombos]);

  const handleAdjustComboItemQty = (comboId: string, itemIdx: number, delta: number) => {
    setInteractiveCombos((prev) =>
      prev.map((combo) => {
        if (combo.id !== comboId) return combo;
        const targetItem = combo.items[itemIdx];
        if (!targetItem) return combo;

        const step =
          targetItem.unit === 'ladle' || targetItem.unit === 'bowl' || targetItem.unit === 'scoop'
            ? 0.5
            : 1;
        const nextQty = Math.max(
          step === 0.5 ? 0.5 : 1,
          Number((targetItem.quantity + delta * step).toFixed(2))
        );

        const nextItems = combo.items.map((it, idx) =>
          idx === itemIdx
            ? buildComboItem(it.food, nextQty, it.unit, it.role, settings.servingCalibration)
            : it
        );

        return recalculateCombo(
          { ...combo, items: nextItems },
          effectiveCalTarget,
          effectiveProtTarget,
          settings.servingCalibration
        );
      })
    );
  };

  const handleResetCombo = (comboId: string) => {
    const orig = generatedCombos.find((c) => c.id === comboId);
    if (!orig) return;
    setInteractiveCombos((prev) => prev.map((c) => (c.id === comboId ? orig : c)));
  };

  const handleLogEntireCombo = async (combo: SmartPlateCombo) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const batchItems = combo.items.map((it) => ({
      foodId: it.food.id,
      foodName: it.food.name,
      dietType: it.food.dietType,
      mealType: selectedMealForLog,
      quantity: it.quantity,
      unit: it.unit,
      grams: it.grams,
      oilLevel: 'Normal' as const,
      nutrition: it.nutrition,
      loggedAt: nowTime,
    }));

    const res = await addFoodLogsBatch(batchItems);
    confetti({ particleCount: 70, spread: 55, origin: { y: 0.65 } });
    setFeedbackToast(
      `Logged "${combo.name}" (${res.count} items • ${res.calories} kcal • ${res.protein}g P) to ${selectedMealForLog.charAt(0) + selectedMealForLog.slice(1).toLowerCase()}! 🚀`
    );
    setTimeout(() => setFeedbackToast(''), 4500);
  };

  const handleSaveComboAsTemplate = async (combo: SmartPlateCombo) => {
    const tpl = await saveMealTemplate({
      name: combo.name,
      description: combo.subtitle,
      defaultMealType: selectedMealForLog,
      userId: 'shared',
      items: comboToTemplateItems(combo),
      totalNutrition: combo.totalNutrition,
      tags: combo.tags,
    });
    confetti({ particleCount: 45, spread: 45, origin: { y: 0.7 } });
    setFeedbackToast(`Saved "${tpl.name}" to your Meal Templates for 1-tap future logging! ✨`);
    setTimeout(() => setFeedbackToast(''), 4500);
  };

  const candidateFoods = useMemo(() => {
    let list: FoodItem[] = [];

    if (scope === 'TODAYS_MENU' && todayHostelMenu) {
      const todayFoodIds = new Set<string>();
      todayHostelMenu.meals.forEach((m) => {
        m.foodIds.forEach((id) => todayFoodIds.add(id));
        m.sidesFoodIds?.forEach((id) => todayFoodIds.add(id));
      });
      list = allFoods.filter((f) => todayFoodIds.has(f.id));
    } else {
      list = allFoods;
    }

    return list.filter((f) => {
      if (dietFilter === 'VEG' && f.dietType !== 'VEG') return false;
      if (dietFilter === 'EGG' && f.dietType === 'NON-VEG') return false;
      if (dietFilter === 'NON-VEG' && f.dietType !== 'NON-VEG') return false;
      return true;
    });
  }, [scope, todayHostelMenu, allFoods, dietFilter]);

  const rankedSuggestions = useMemo(() => {
    const scored = candidateFoods.map((f) => {
      const servingGrams = f.defaultServing.grams;
      const ratio = servingGrams / 100;
      const calories = Math.round(f.per100g.calories * ratio);
      const protein = Number((f.per100g.protein * ratio).toFixed(1));
      const carbs = Number((f.per100g.carbs * ratio).toFixed(1));
      const fat = Number((f.per100g.fat * ratio).toFixed(1));
      const fiber = Number(((f.per100g.fiber || 0) * ratio).toFixed(1));
      const proteinDensity = getProteinDensity(protein, calories);
      const fiberDensity = getFiberDensity(fiber, calories);

      let fitScore = 0;
      if (remainingProtein > 0) {
        fitScore += protein * 5;
        fitScore += proteinDensity * 3;
      }
      if (calories <= remainingCalories + 50) {
        fitScore += 25;
      } else {
        fitScore -= (calories - remainingCalories) * 0.1;
      }

      return {
        food: f,
        calories,
        protein,
        carbs,
        fat,
        fiber,
        proteinDensity,
        fiberDensity,
        fitScore,
        servingDesc: `${f.defaultServing.amount} ${f.defaultServing.unit} (~${servingGrams}g)`,
      };
    });

    switch (sortBy) {
      case 'PROTEIN_DENSITY':
        return scored.sort((a, b) => b.proteinDensity - a.proteinDensity);
      case 'HIGHEST_PROTEIN':
        return scored.sort((a, b) => b.protein - a.protein);
      case 'LOWEST_CALORIES':
        return scored.sort((a, b) => a.calories - b.calories);
      case 'HIGHEST_FIBER':
        return scored.sort((a, b) => b.fiber - a.fiber);
      case 'LOWEST_FAT':
        return scored.sort((a, b) => a.fat - b.fat);
      default:
        return scored.sort((a, b) => b.fitScore - a.fitScore);
    }
  }, [candidateFoods, sortBy, remainingCalories, remainingProtein]);

  const handleQuickLogSuggestion = async (food: FoodItem) => {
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
      mealType: selectedMealForLog,
      quantity: food.defaultServing.amount,
      unit: food.defaultServing.unit,
      grams: food.defaultServing.grams,
      oilLevel: 'Normal',
      nutrition: nut,
      loggedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    setFeedbackToast(`Logged ${food.name} to ${selectedMealForLog.charAt(0) + selectedMealForLog.slice(1).toLowerCase()}!`);
    setTimeout(() => setFeedbackToast(''), 3500);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Header & Target Remaining Summary */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Smart Meal & Plate Solver
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="text-xs font-semibold text-slate-500">
                {currentDayName} Hostel Menu
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
              What Should I Eat Next?
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              Build complete, macro-calibrated hostel plates or browse top individual foods for your remaining budget.
            </p>
          </div>

          {/* Primary View Mode Switcher */}
          <div className="flex rounded-2xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
            <button
              onClick={() => setViewMode('SMART_COMBOS')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all ${
                viewMode === 'SMART_COMBOS'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Smart Plate Combos</span>
            </button>
            <button
              onClick={() => setViewMode('SINGLE_FOODS')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all ${
                viewMode === 'SINGLE_FOODS'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Individual Foods</span>
            </button>
          </div>
        </div>

        {/* Feedback Toast */}
        {feedbackToast && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2 animate-fadeIn">
            <span className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              {feedbackToast}
            </span>
            <button onClick={() => setFeedbackToast('')} className="text-[10px] underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Remaining Budget Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200/60 dark:border-orange-900/40">
            <span className="text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400">
              Daily Calories Left
            </span>
            <div className="text-lg font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
              {remainingCalories} <span className="text-xs font-normal text-slate-500">kcal</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/40">
            <span className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">
              Protein Needed
            </span>
            <div className="text-lg font-extrabold text-blue-700 dark:text-blue-300 mt-0.5">
              {remainingProtein}g
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/40">
            <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
              Carbs Left
            </span>
            <div className="text-lg font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
              {remainingCarbs}g
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200/60 dark:border-purple-900/40">
            <span className="text-[10px] font-bold uppercase text-purple-600 dark:text-purple-400">
              Fat Left
            </span>
            <div className="text-lg font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
              {remainingFat}g
            </div>
          </div>
        </div>

        {/* Filter & Controls Bar */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            {/* Meal Type Selector */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-bold text-slate-400">Meal:</span>
              <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 font-bold">
                {(['BREAKFAST', 'LUNCH', 'TIFFIN', 'DINNER'] as const).map((mType) => (
                  <button
                    key={mType}
                    onClick={() => setSelectedMealForLog(mType)}
                    className={`px-2.5 py-1 rounded-lg transition-all ${
                      selectedMealForLog === mType
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {mType.charAt(0) + mType.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Diet Filter */}
            <div className="flex items-center gap-1 text-xs">
              {(['ALL', 'VEG', 'EGG', 'NON-VEG'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDietFilter(d)}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    dietFilter === d
                      ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {viewMode === 'SMART_COMBOS' ? (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-xl border border-emerald-200 dark:border-emerald-800 transition-all hover:bg-emerald-100 dark:hover:bg-emerald-900/40">
                <input
                  type="checkbox"
                  checked={avoidOilyMaidaSweet}
                  onChange={(e) => setAvoidOilyMaidaSweet(e.target.checked)}
                  className="rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                />
                <span>🌿 Zero-Oil & Clean Fuel (No Thepla/Puri/Paratha)</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  if (!useCustomBudget) {
                    setCustomCalTarget(defaultMealCalBudget);
                    setCustomProtTarget(defaultMealProtBudget);
                  }
                  setUseCustomBudget(!useCustomBudget);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold border transition-all ${
                  useCustomBudget
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>
                  {useCustomBudget
                    ? `Target: ${effectiveCalTarget} kcal • ${effectiveProtTarget}g P`
                    : `Auto Target (${effectiveCalTarget} kcal • ${effectiveProtTarget}g P)`}
                </span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs">
              <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
                <button
                  onClick={() => setScope('TODAYS_MENU')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    scope === 'TODAYS_MENU'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Today's Menu
                </button>
                <button
                  onClick={() => setScope('ALL_DATABASE')}
                  className={`px-2.5 py-1 rounded-lg transition-all ${
                    scope === 'ALL_DATABASE'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  All Foods
                </button>
              </div>

              <span className="font-bold text-slate-400">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-800 dark:text-slate-200"
              >
                <option value="PROTEIN_DENSITY">Best Protein / 100 kcal</option>
                <option value="HIGHEST_PROTEIN">Highest Protein / Serving</option>
                <option value="LOWEST_CALORIES">Lowest Calories</option>
                <option value="HIGHEST_FIBER">Highest Fiber</option>
                <option value="LOWEST_FAT">Lowest Fat</option>
              </select>
            </div>
          )}
        </div>

        {/* Custom Plate Target Sliders (when active) */}
        {viewMode === 'SMART_COMBOS' && useCustomBudget && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-orange-600 dark:text-orange-400">Plate Calorie Target (≤ 800 kcal Barrier)</span>
                <span className="text-slate-900 dark:text-slate-100">{customCalTarget} kcal</span>
              </div>
              <input
                type="range"
                min={200}
                max={800}
                step={25}
                value={customCalTarget}
                onChange={(e) => setCustomCalTarget(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span className="text-blue-600 dark:text-blue-400">Plate Protein Target</span>
                <span className="text-slate-900 dark:text-slate-100">{customProtTarget}g Protein</span>
              </div>
              <input
                type="range"
                min={15}
                max={80}
                step={5}
                value={customProtTarget}
                onChange={(e) => setCustomProtTarget(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* MODE 1: SMART PLATE COMBOS SOLVER */}
      {/* ================================================================= */}
      {viewMode === 'SMART_COMBOS' && (
        <div className="max-w-3xl mx-auto w-full space-y-5">
          {interactiveCombos.map((combo) => (
            <div
              key={combo.id}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between space-y-4 hover:border-blue-400 dark:hover:border-blue-700 transition-all"
            >
              <div className="space-y-3">
                {/* Combo Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      {combo.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-slate-100">
                      {combo.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {combo.subtitle}
                    </p>
                  </div>

                  <div className="flex flex-col items-end shrink-0">
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                      {combo.matchScore}% Fit
                    </span>
                    <button
                      type="button"
                      onClick={() => handleResetCombo(combo.id)}
                      title="Reset portion adjustments"
                      className="text-[10px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center gap-1 mt-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>

                {/* Plate Macro Summary Bar */}
                <div className="grid grid-cols-4 gap-2 text-center p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/60">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-orange-600 dark:text-orange-400">
                      Calories
                    </div>
                    <div className="text-sm font-black text-slate-900 dark:text-slate-100">
                      {combo.totalNutrition.calories}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-blue-600 dark:text-blue-400">
                      Protein
                    </div>
                    <div className="text-sm font-black text-blue-700 dark:text-blue-300">
                      {combo.totalNutrition.protein}g
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
                      Carbs / Fat
                    </div>
                    <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">
                      {combo.totalNutrition.carbs}g / {combo.totalNutrition.fat}g
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                      Density
                    </div>
                    <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
                      {combo.proteinDensity}g/100cal
                    </div>
                  </div>
                </div>

                {/* Interactive Plate Items List */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200/70 dark:border-slate-800 rounded-2xl overflow-hidden">
                  {combo.items.map((item, idx) => (
                    <div
                      key={`${combo.id}_${item.food.id}_${idx}`}
                      className="p-3 flex items-center justify-between gap-2 bg-white dark:bg-slate-900 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              item.food.dietType === 'VEG'
                                ? 'bg-emerald-500'
                                : item.food.dietType === 'EGG'
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                            }`}
                          />
                          <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {item.food.name}
                          </span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                            {item.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.nutrition.calories} kcal •{' '}
                          <span className="font-semibold text-blue-600 dark:text-blue-400">
                            {item.nutrition.protein}g P
                          </span>{' '}
                          • ~{item.grams}g
                        </div>
                      </div>

                      {/* Quantity Stepper */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-xl p-0.5 border border-slate-200 dark:border-slate-700">
                          <button
                            type="button"
                            onClick={() => handleAdjustComboItemQty(combo.id, idx, -1)}
                            className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                            title="Decrease portion"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                            {item.quantity} {item.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAdjustComboItemQty(combo.id, idx, 1)}
                            className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                            title="Increase portion"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Why It Works Insight */}
                <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-blue-50/40 dark:bg-blue-950/20 p-2.5 rounded-xl border border-blue-100/60 dark:border-blue-900/30">
                  💡 <span className="font-semibold text-slate-700 dark:text-slate-300">Why this works:</span>{' '}
                  {combo.whyItWorks}
                </p>
              </div>

              {/* Action Buttons: Log Entire Plate & Save as Template */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleLogEntireCombo(combo)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-1.5"
                >
                  <Utensils className="w-3.5 h-3.5" />
                  <span>
                    Log Plate to {selectedMealForLog.charAt(0) + selectedMealForLog.slice(1).toLowerCase()}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveComboAsTemplate(combo)}
                  className="py-2.5 px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-bold border border-slate-200 dark:border-slate-700 transition-all flex items-center gap-1.5 shrink-0"
                  title="Save this combo to your reusable Meal Templates"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Save Template</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================================================================= */}
      {/* MODE 2: INDIVIDUAL FOODS RANKING */}
      {/* ================================================================= */}
      {viewMode === 'SINGLE_FOODS' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rankedSuggestions.length === 0 ? (
            <div className="col-span-full p-12 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
              No foods match your selected filter criteria.
            </div>
          ) : (
            rankedSuggestions.slice(0, 12).map((item, index) => (
              <div
                key={item.food.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between space-y-4 hover:border-blue-400 dark:hover:border-blue-700 transition-all group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            item.food.dietType === 'VEG'
                              ? 'bg-emerald-500'
                              : item.food.dietType === 'EGG'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                        />
                        <h4 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
                          {item.food.name}
                        </h4>
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Standard: {item.servingDesc}
                      </span>
                    </div>

                    <span className="text-xs font-black text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-lg shrink-0">
                      #{index + 1}
                    </span>
                  </div>

                  {/* Macro breakdown pills */}
                  <div className="grid grid-cols-3 gap-2 text-center mt-3">
                    <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/30">
                      <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">
                        Protein
                      </div>
                      <div className="text-sm font-extrabold text-blue-700 dark:text-blue-300 mt-0.5">
                        {item.protein}g
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-orange-50 dark:bg-orange-950/30">
                      <div className="text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase">
                        Calories
                      </div>
                      <div className="text-sm font-extrabold text-slate-800 dark:text-slate-100 mt-0.5">
                        {item.calories}
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/30">
                      <div className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">
                        Density
                      </div>
                      <div className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300 mt-0.5">
                        {item.proteinDensity}g
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-2 px-1">
                    <span>Carbs: {item.carbs}g</span>
                    <span>Fat: {item.fat}g</span>
                    <span>Fiber: {item.fiber}g</span>
                  </div>
                </div>

                {/* 1-Click Log Button */}
                <button
                  onClick={() => handleQuickLogSuggestion(item.food)}
                  className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 group-hover:bg-blue-600 group-hover:text-white shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    Log to {selectedMealForLog.charAt(0) + selectedMealForLog.slice(1).toLowerCase()}
                  </span>
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
