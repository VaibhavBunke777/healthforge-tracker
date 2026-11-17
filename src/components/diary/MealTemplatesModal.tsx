import React, { useState, useMemo } from 'react';
import { Modal } from '../layout/Modal';
import { useApp } from '../../context/AppContext';
import { MealTemplate, MealTemplateItem, MealType, ServingUnit, FoodItem } from '../../types/nutrition';
import {
  calculateFoodNutrition,
  calculateGramsForUnit,
  aggregateNutrition,
} from '../../utils/nutritionMath';
import {
  Bookmark,
  Plus,
  Trash2,
  Utensils,
  Search,
  Sparkles,
  Check,
  Minus,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface MealTemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMealType?: MealType;
  onTemplateLogged?: (msg: string) => void;
}

export const MealTemplatesModal: React.FC<MealTemplatesModalProps> = ({
  isOpen,
  onClose,
  defaultMealType = 'LUNCH',
  onTemplateLogged,
}) => {
  const {
    mealTemplates,
    saveMealTemplate,
    deleteMealTemplate,
    logMealTemplate,
    allFoods,
    settings,
  } = useApp();

  const [activeMode, setActiveMode] = useState<'BROWSE' | 'CREATE'>('BROWSE');
  const [targetMealType, setTargetMealType] = useState<MealType>(defaultMealType);
  const [filterMealType, setFilterMealType] = useState<MealType | 'ALL'>('ALL');
  const [scaleByTemplate, setScaleByTemplate] = useState<Record<string, number>>({});

  // Create Template state
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDefaultMeal, setNewDefaultMeal] = useState<MealType>(defaultMealType);
  const [foodSearch, setFoodSearch] = useState('');
  const [draftItems, setDraftItems] = useState<MealTemplateItem[]>([]);

  const filteredTemplates = useMemo(() => {
    return mealTemplates.filter((t) => {
      if (filterMealType !== 'ALL' && t.defaultMealType !== filterMealType) return false;
      return true;
    });
  }, [mealTemplates, filterMealType]);

  const searchResults = useMemo(() => {
    const q = foodSearch.trim().toLowerCase();
    if (!q) return allFoods.slice(0, 8);
    return allFoods
      .filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q) ||
          f.aliases?.some((a) => a.toLowerCase().includes(q))
      )
      .slice(0, 10);
  }, [allFoods, foodSearch]);

  const draftTotals = useMemo(() => {
    return aggregateNutrition(
      draftItems.map((it, idx) => ({
        ...it,
        id: `d_${idx}`,
        mealType: newDefaultMeal,
        loggedAt: '12:00',
      }))
    );
  }, [draftItems, newDefaultMeal]);

  const handleAddFoodToDraft = (food: FoodItem) => {
    const existingIdx = draftItems.findIndex((i) => i.foodId === food.id);
    if (existingIdx >= 0) {
      handleUpdateDraftItemQty(existingIdx, 1);
      return;
    }

    const qty = food.defaultServing.amount || 1;
    const unit = food.defaultServing.unit;
    const grams = Math.round(calculateGramsForUnit(food, unit, qty, settings.servingCalibration));
    const nutrition = calculateFoodNutrition(
      food,
      qty,
      unit,
      'Normal',
      undefined,
      settings.servingCalibration
    );

    setDraftItems((prev) => [
      ...prev,
      {
        foodId: food.id,
        foodName: food.name,
        dietType: food.dietType,
        quantity: qty,
        unit,
        grams,
        oilLevel: 'Normal',
        nutrition,
      },
    ]);
  };

  const handleUpdateDraftItemQty = (idx: number, delta: number) => {
    setDraftItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const food = allFoods.find((f) => f.id === item.foodId);
        const step = item.unit === 'ladle' || item.unit === 'bowl' || item.unit === 'scoop' ? 0.5 : 1;
        const nextQty = Math.max(step === 0.5 ? 0.5 : 1, Number((item.quantity + delta * step).toFixed(2)));
        const grams = food
          ? Math.round(calculateGramsForUnit(food, item.unit, nextQty, settings.servingCalibration))
          : Math.round((item.grams / item.quantity) * nextQty);
        const nutrition = food
          ? calculateFoodNutrition(food, nextQty, item.unit, 'Normal', undefined, settings.servingCalibration)
          : item.nutrition;
        return {
          ...item,
          quantity: nextQty,
          grams,
          nutrition,
        };
      })
    );
  };

  const handleUpdateDraftItemUnit = (idx: number, newUnit: ServingUnit) => {
    setDraftItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const food = allFoods.find((f) => f.id === item.foodId);
        if (!food) return item;
        const grams = Math.round(calculateGramsForUnit(food, newUnit, item.quantity, settings.servingCalibration));
        const nutrition = calculateFoodNutrition(
          food,
          item.quantity,
          newUnit,
          'Normal',
          undefined,
          settings.servingCalibration
        );
        return {
          ...item,
          unit: newUnit,
          grams,
          nutrition,
        };
      })
    );
  };

  const handleRemoveDraftItem = (idx: number) => {
    setDraftItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || draftItems.length === 0) return;

    await saveMealTemplate({
      name: newName.trim(),
      description:
        newDesc.trim() ||
        draftItems.map((i) => `${i.quantity} ${i.unit} ${i.foodName.split('(')[0].trim()}`).join(', '),
      defaultMealType: newDefaultMeal,
      userId: 'shared',
      items: draftItems,
      totalNutrition: draftTotals,
      tags: ['Custom Template', newDefaultMeal],
    });

    setNewName('');
    setNewDesc('');
    setDraftItems([]);
    setActiveMode('BROWSE');
  };

  const handleLogTemplateClick = async (tpl: MealTemplate) => {
    const scale = scaleByTemplate[tpl.id] || 1;
    const res = await logMealTemplate(tpl, targetMealType, scale);
    confetti({ particleCount: 65, spread: 55, origin: { y: 0.65 } });
    if (onTemplateLogged) {
      onTemplateLogged(
        `Logged template "${tpl.name}" (${res.count} items • ${res.calories} kcal • ${res.protein}g P) to ${targetMealType.charAt(0) + targetMealType.slice(1).toLowerCase()}! 🚀`
      );
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Saved Meal Templates & Combos"
      subtitle="Log your go-to meal combinations in 1 tap or build custom multi-item templates"
      maxWidth="2xl"
    >
      <div className="space-y-4">
        {/* Top Mode & Target Meal Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveMode('BROWSE')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeMode === 'BROWSE'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Saved Templates ({mealTemplates.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('CREATE')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${
                activeMode === 'CREATE'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Template</span>
            </button>
          </div>

          {activeMode === 'BROWSE' && (
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-slate-400">Log to Meal:</span>
              <select
                value={targetMealType}
                onChange={(e) => setTargetMealType(e.target.value as MealType)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-800 dark:text-slate-100"
              >
                <option value="BREAKFAST">Breakfast</option>
                <option value="LUNCH">Lunch</option>
                <option value="TIFFIN">Tiffin / Snack</option>
                <option value="DINNER">Dinner</option>
              </select>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* BROWSE SAVED TEMPLATES */}
        {/* ========================================================= */}
        {activeMode === 'BROWSE' && (
          <div className="space-y-3">
            {/* Filter chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {(['ALL', 'BREAKFAST', 'LUNCH', 'TIFFIN', 'DINNER'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFilterMealType(m)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                    filterMealType === m
                      ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m === 'ALL' ? 'All Templates' : m.charAt(0) + m.slice(1).toLowerCase()}
                </button>
              ))}
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {filteredTemplates.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                  No meal templates found. Click "Create New Template" above or save any meal directly from your Food Diary!
                </div>
              ) : (
                filteredTemplates.map((tpl) => {
                  const scale = scaleByTemplate[tpl.id] || 1;
                  const scaledCal = Math.round(tpl.totalNutrition.calories * scale);
                  const scaledProt = Number((tpl.totalNutrition.protein * scale).toFixed(1));
                  const scaledCarbs = Number((tpl.totalNutrition.carbs * scale).toFixed(1));
                  const scaledFat = Number((tpl.totalNutrition.fat * scale).toFixed(1));

                  return (
                    <div
                      key={tpl.id}
                      className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                              {tpl.defaultMealType}
                            </span>
                            <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                              {tpl.name}
                            </h4>
                          </div>
                          {tpl.description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {tpl.description}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => deleteMealTemplate(tpl.id)}
                          title="Delete template"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Items pills */}
                      <div className="flex flex-wrap gap-1.5">
                        {tpl.items.map((it, idx) => (
                          <span
                            key={`${tpl.id}_it_${idx}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                it.dietType === 'VEG'
                                  ? 'bg-emerald-500'
                                  : it.dietType === 'EGG'
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                              }`}
                            />
                            <span>
                              {Number((it.quantity * scale).toFixed(2))} {it.unit}{' '}
                              {it.foodName.split('(')[0].trim()}
                            </span>
                          </span>
                        ))}
                      </div>

                      {/* Footer with Macro Summary, Scale Multiplier & Log Button */}
                      <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 text-xs">
                          <span className="font-extrabold text-slate-900 dark:text-slate-100">
                            {scaledCal} kcal
                          </span>
                          <span className="font-extrabold text-blue-600 dark:text-blue-400">
                            {scaledProt}g P
                          </span>
                          <span className="text-slate-500">
                            {scaledCarbs}g C • {scaledFat}g F
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* Portion Multiplier */}
                          <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5 text-[11px] font-bold">
                            {[0.5, 1, 1.5, 2].map((mult) => (
                              <button
                                key={mult}
                                type="button"
                                onClick={() =>
                                  setScaleByTemplate((prev) => ({ ...prev, [tpl.id]: mult }))
                                }
                                className={`px-2 py-0.5 rounded-lg transition-all ${
                                  scale === mult
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                                }`}
                              >
                                {mult}x
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleLogTemplateClick(tpl)}
                            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-xs font-bold shadow-sm flex items-center gap-1.5"
                          >
                            <Utensils className="w-3.5 h-3.5" />
                            <span>Log Meal</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* CREATE NEW TEMPLATE */}
        {/* ========================================================= */}
        {activeMode === 'CREATE' && (
          <form onSubmit={handleCreateTemplate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Template Name *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Hostel Post-Gym Egg & Dal Plate"
                  className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Default Meal
                </label>
                <select
                  value={newDefaultMeal}
                  onChange={(e) => setNewDefaultMeal(e.target.value as MealType)}
                  className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  <option value="BREAKFAST">Breakfast</option>
                  <option value="LUNCH">Lunch</option>
                  <option value="TIFFIN">Tiffin / Snack</option>
                  <option value="DINNER">Dinner</option>
                </select>
              </div>
            </div>

            {/* Search Foods to Add */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Search & Add Foods to Template
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={foodSearch}
                  onChange={(e) => setFoodSearch(e.target.value)}
                  placeholder="Search roti, dal, egg, whey, paneer, banana..."
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {searchResults.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => handleAddFoodToDraft(food)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700 transition-colors"
                  >
                    <Plus className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                    <span>{food.name.split('(')[0].trim()}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Items in Template */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                <span>Template Items ({draftItems.length})</span>
                <span>
                  Total: {draftTotals.calories} kcal •{' '}
                  <span className="text-blue-600 dark:text-blue-400">{draftTotals.protein}g P</span>
                </span>
              </div>

              {draftItems.length === 0 ? (
                <div className="p-5 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                  Click any food chip above to add items to your meal template.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl max-h-52 overflow-y-auto">
                  {draftItems.map((item, idx) => {
                    const foodObj = allFoods.find((f) => f.id === item.foodId);
                    return (
                      <div
                        key={`${item.foodId}_${idx}`}
                        className="p-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                            {item.foodName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {item.nutrition.calories} kcal • {item.nutrition.protein}g P
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
                            <button
                              type="button"
                              onClick={() => handleUpdateDraftItemQty(idx, -1)}
                              className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 font-bold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => handleUpdateDraftItemQty(idx, 1)}
                              className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          {foodObj && (
                            <select
                              value={item.unit}
                              onChange={(e) =>
                                handleUpdateDraftItemUnit(idx, e.target.value as ServingUnit)
                              }
                              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                            >
                              {foodObj.servingOptions.map((opt) => (
                                <option key={opt.unit} value={opt.unit}>
                                  {opt.unit}
                                </option>
                              ))}
                            </select>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemoveDraftItem(idx)}
                            className="p-1 text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveMode('BROWSE')}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newName.trim() || draftItems.length === 0}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/20"
              >
                Save Meal Template
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
