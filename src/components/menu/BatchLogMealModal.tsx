import React, { useState, useMemo } from 'react';
import { Modal } from '../layout/Modal';
import { useApp } from '../../context/AppContext';
import { FoodItem, MealType, ServingUnit, MealTemplateItem } from '../../types/nutrition';
import { calculateFoodNutrition, calculateGramsForUnit, aggregateNutrition } from '../../utils/nutritionMath';
import { Check, Plus, Minus, Utensils, BookmarkPlus } from 'lucide-react';
import confetti from 'canvas-confetti';

interface BatchLogItemState {
  foodId: string;
  selected: boolean;
  quantity: number;
  unit: ServingUnit;
}

interface BatchLogMealModalProps {
  isOpen: boolean;
  onClose: () => void;
  mealType: MealType;
  title: string;
  foodIds: string[];
}

export const BatchLogMealModal: React.FC<BatchLogMealModalProps> = ({
  isOpen,
  onClose,
  mealType,
  title,
  foodIds,
}) => {
  const { allFoods, addFoodLogsBatch, saveMealTemplate, settings } = useApp();
  const [templateSavedMsg, setTemplateSavedMsg] = useState('');

  const foodsInMeal: FoodItem[] = useMemo(() => {
    return foodIds
      .map((id) => allFoods.find((f) => f.id === id))
      .filter((f): f is FoodItem => !!f);
  }, [foodIds, allFoods]);

  const [itemsState, setItemsState] = useState<Record<string, BatchLogItemState>>(() => {
    const state: Record<string, BatchLogItemState> = {};
    foodsInMeal.forEach((f) => {
      state[f.id] = {
        foodId: f.id,
        selected: false, // User checks what they ate
        quantity: f.defaultServing.amount || 1,
        unit: f.defaultServing.unit || 'piece',
      };
    });
    return state;
  });

  // Calculate live total for selected items
  const totals = useMemo(() => {
    let calories = 0;
    let protein = 0;
    let selectedCount = 0;

    foodsInMeal.forEach((f) => {
      const s = itemsState[f.id];
      if (s && s.selected) {
        selectedCount++;
        const nut = calculateFoodNutrition(f, s.quantity, s.unit, 'Normal', undefined, settings.servingCalibration);
        calories += nut.calories;
        protein += nut.protein;
      }
    });

    return {
      calories,
      protein: Number(protein.toFixed(1)),
      selectedCount,
    };
  }, [foodsInMeal, itemsState, settings.servingCalibration]);

  const toggleSelect = (foodId: string) => {
    setItemsState((prev) => ({
      ...prev,
      [foodId]: {
        ...prev[foodId],
        selected: !prev[foodId]?.selected,
      },
    }));
  };

  const updateQuantity = (foodId: string, delta: number) => {
    setItemsState((prev) => {
      const current = prev[foodId]?.quantity || 1;
      const next = Math.max(0.25, Number((current + delta).toFixed(2)));
      return {
        ...prev,
        [foodId]: {
          ...prev[foodId],
          quantity: next,
          selected: true, // Auto-select when modifying
        },
      };
    });
  };

  const updateUnit = (foodId: string, unit: ServingUnit) => {
    setItemsState((prev) => ({
      ...prev,
      [foodId]: {
        ...prev[foodId],
        unit,
        selected: true,
      },
    }));
  };

  const handleBatchLog = async () => {
    const selectedFoods = foodsInMeal.filter((f) => itemsState[f.id]?.selected);
    if (selectedFoods.length === 0) return;

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const batchItems = selectedFoods.map((food) => {
      const s = itemsState[food.id];
      const grams = calculateGramsForUnit(food, s.unit, s.quantity, settings.servingCalibration);
      const nut = calculateFoodNutrition(food, s.quantity, s.unit, 'Normal', undefined, settings.servingCalibration);

      return {
        foodId: food.id,
        foodName: food.name,
        dietType: food.dietType,
        mealType: mealType,
        quantity: s.quantity,
        unit: s.unit,
        grams: Math.round(grams),
        oilLevel: 'Normal' as const,
        nutrition: nut,
        loggedAt: nowTime,
      };
    });

    await addFoodLogsBatch(batchItems);
    onClose();
  };

  const handleSaveSelectedAsTemplate = async () => {
    const selectedFoods = foodsInMeal.filter((f) => itemsState[f.id]?.selected);
    if (selectedFoods.length === 0) return;

    const tplItems: MealTemplateItem[] = selectedFoods.map((food) => {
      const s = itemsState[food.id];
      const grams = Math.round(calculateGramsForUnit(food, s.unit, s.quantity, settings.servingCalibration));
      const nutrition = calculateFoodNutrition(food, s.quantity, s.unit, 'Normal', undefined, settings.servingCalibration);
      return {
        foodId: food.id,
        foodName: food.name,
        dietType: food.dietType,
        quantity: s.quantity,
        unit: s.unit,
        grams,
        oilLevel: 'Normal',
        nutrition,
      };
    });

    const totalNutrition = aggregateNutrition(
      tplItems.map((it, idx) => ({
        ...it,
        id: `b_${idx}`,
        mealType,
        loggedAt: '12:00',
      }))
    );

    const saved = await saveMealTemplate({
      name: `${title} Plate`,
      description: tplItems.map((i) => `${i.quantity} ${i.unit} ${i.foodName.split('(')[0].trim()}`).join(', '),
      defaultMealType: mealType,
      userId: 'shared',
      items: tplItems,
      totalNutrition,
      tags: ['Hostel Menu', title],
    });

    confetti({ particleCount: 50, spread: 45, origin: { y: 0.7 } });
    setTemplateSavedMsg(`Saved "${saved.name}" to your Meal Templates!`);
    setTimeout(() => setTemplateSavedMsg(''), 3500);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Log ${title}`}
      subtitle="Select the items and quantities you ate to log together"
      maxWidth="2xl"
    >
      <div className="space-y-4">
        {templateSavedMsg && (
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{templateSavedMsg}</span>
          </div>
        )}

        {/* Items Checklist with Portion Steppers */}
        <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl max-h-[380px] overflow-y-auto bg-slate-50/40 dark:bg-slate-900/30">
          {foodsInMeal.map((f) => {
            const state = itemsState[f.id] || {
              foodId: f.id,
              selected: false,
              quantity: f.defaultServing.amount || 1,
              unit: f.defaultServing.unit || 'piece',
            };

            const itemNut = calculateFoodNutrition(
              f,
              state.quantity,
              state.unit,
              'Normal',
              undefined,
              settings.servingCalibration
            );

            return (
              <div
                key={f.id}
                onClick={() => toggleSelect(f.id)}
                className={`p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-all ${
                  state.selected
                    ? 'bg-blue-50/70 dark:bg-blue-950/40 border-l-4 border-blue-600'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                {/* Left: Checkbox + Name */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-all ${
                      state.selected
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                    }`}
                  >
                    {state.selected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          f.dietType === 'VEG'
                            ? 'bg-emerald-500'
                            : f.dietType === 'EGG'
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                      />
                      <span className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                        {f.name}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {itemNut.calories} kcal • {itemNut.protein}g protein
                    </div>
                  </div>
                </div>

                {/* Right: Quantity Controls (stops propagation so clicking buttons doesn't toggle uncheck) */}
                <div
                  className="flex items-center gap-2 self-end sm:self-auto"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5 shadow-sm">
                    <button
                      type="button"
                      onClick={() => updateQuantity(f.id, -(state.quantity <= 1 ? 0.25 : 1))}
                      className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center font-bold text-xs text-slate-800 dark:text-slate-100">
                      {state.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(f.id, state.quantity < 1 ? 0.25 : 1)}
                      className="p-1 text-slate-500 hover:text-slate-800 dark:hover:text-white"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <select
                    value={state.unit}
                    onChange={(e) => updateUnit(f.id, e.target.value as ServingUnit)}
                    className="text-xs font-semibold px-2 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                  >
                    {f.servingOptions.map((opt) => (
                      <option key={opt.unit} value={opt.unit}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Summary & Confirm Button */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Selected: <span className="font-bold text-slate-800 dark:text-slate-200">{totals.selectedCount} foods</span>
            </div>
            <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100 flex items-center gap-2 mt-0.5">
              <span>{totals.calories} kcal</span>
              <span className="text-blue-600 dark:text-blue-400">• {totals.protein}g Protein</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveSelectedAsTemplate}
              disabled={totals.selectedCount === 0}
              className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 disabled:opacity-50 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-bold border border-slate-200 dark:border-slate-700 transition-all flex items-center gap-1.5"
            >
              <BookmarkPlus className="w-4 h-4" />
              <span>Save as Template</span>
            </button>

            <button
              onClick={handleBatchLog}
              disabled={totals.selectedCount === 0}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all flex items-center gap-2"
            >
              <Utensils className="w-4 h-4" />
              <span>Log Selected ({totals.selectedCount})</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
