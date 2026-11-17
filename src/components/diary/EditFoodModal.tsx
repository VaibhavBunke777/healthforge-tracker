import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../layout/Modal';
import { DBMealLogItem } from '../../database/db';
import { FoodItem, MealType, ServingUnit, DietType, MacroNutrients, MicroNutrients } from '../../types/nutrition';
import { calculateFoodNutrition, calculateGramsForUnit } from '../../utils/nutritionMath';
import {
  Trash2,
  Save,
  RotateCcw,
  Droplet,
  Clock,
  Plus,
  Minus,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ActiveUserId } from '../../types/goals';

interface EditFoodModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: DBMealLogItem | null;
}

const COMMON_SERVING_UNITS: { unit: ServingUnit; label: string }[] = [
  { unit: 'serving', label: 'Serving' },
  { unit: 'piece', label: 'Piece' },
  { unit: 'bowl', label: 'Bowl' },
  { unit: 'ladle', label: 'Ladle' },
  { unit: 'cup', label: 'Cup' },
  { unit: 'plate', label: 'Plate' },
  { unit: 'glass', label: 'Glass' },
  { unit: 'roti', label: 'Roti' },
  { unit: 'paratha', label: 'Paratha' },
  { unit: 'scoop', label: 'Scoop' },
  { unit: 'spoon', label: 'Spoon' },
  { unit: 'tbsp', label: 'Tbsp' },
  { unit: 'tsp', label: 'Tsp' },
  { unit: 'g', label: 'Grams (g)' },
  { unit: 'ml', label: 'Milliliters (ml)' },
];

export const EditFoodModal: React.FC<EditFoodModalProps> = ({ isOpen, onClose, item }) => {
  const { allFoods, updateFoodLog, deleteFoodLog, copyMealToUser, activeUser, settings } = useApp();

  const otherUserId: ActiveUserId = activeUser === 'vaibhav' ? 'manav' : 'vaibhav';
  const otherUserName = activeUser === 'vaibhav' ? 'Manav' : 'Vaibhav';

  // Find linked food item in database if available
  const linkedFood = useMemo(() => {
    if (!item) return null;
    return allFoods.find((f) => f.id === item.foodId) || null;
  }, [item, allFoods]);

  // Form State
  const [foodName, setFoodName] = useState('');
  const [mealType, setMealType] = useState<MealType>('LUNCH');
  const [dietType, setDietType] = useState<DietType>('VEG');
  const [quantity, setQuantity] = useState<number>(1);
  const [unit, setUnit] = useState<ServingUnit>('serving');
  const [oilLevel, setOilLevel] = useState<'Low' | 'Normal' | 'High'>('Normal');
  const [loggedAt, setLoggedAt] = useState('');
  const [notes, setNotes] = useState('');

  // Manual Macro Override state
  const [isManualOverride, setIsManualOverride] = useState<boolean>(false);
  const [manualCalories, setManualCalories] = useState<string>('0');
  const [manualProtein, setManualProtein] = useState<string>('0');
  const [manualCarbs, setManualCarbs] = useState<string>('0');
  const [manualFat, setManualFat] = useState<string>('0');
  const [manualFiber, setManualFiber] = useState<string>('0');
  const [manualGrams, setManualGrams] = useState<string>('100');

  // Confirmation before delete
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Sync state whenever opened item changes
  useEffect(() => {
    if (item) {
      setFoodName(item.foodName);
      setMealType(item.mealType);
      setDietType(item.dietType || 'VEG');
      setQuantity(item.quantity || 1);
      setUnit(item.unit || 'serving');
      setOilLevel(item.oilLevel || 'Normal');
      setLoggedAt(item.loggedAt || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setNotes(item.notes || '');

      // Set manual nutrition fields to current values
      setManualCalories(String(item.nutrition?.calories ?? 0));
      setManualProtein(String(item.nutrition?.protein ?? 0));
      setManualCarbs(String(item.nutrition?.carbs ?? 0));
      setManualFat(String(item.nutrition?.fat ?? 0));
      setManualFiber(String(item.nutrition?.fiber ?? 0));
      setManualGrams(String(item.grams ?? 100));

      // If item is not in food database (e.g. quick macro add), default to manual override
      const inDb = allFoods.some((f) => f.id === item.foodId);
      setIsManualOverride(!inDb);
      setShowDeleteConfirm(false);
    }
  }, [item, allFoods]);

  // Available serving unit options
  const servingOptions = useMemo(() => {
    if (linkedFood && linkedFood.servingOptions && linkedFood.servingOptions.length > 0) {
      const options = [...linkedFood.servingOptions];
      // Ensure current unit is included even if custom
      if (!options.some((o) => o.unit === unit)) {
        options.push({ unit, label: unit, grams: item?.grams ? item.grams / (quantity || 1) : 100 });
      }
      return options;
    }
    return COMMON_SERVING_UNITS.map((u) => ({
      unit: u.unit,
      label: u.label,
      grams: 100,
    }));
  }, [linkedFood, unit, quantity, item?.grams]);

  // Auto-calculated nutrition when linked to food item and not in manual override
  const calculatedNutrition = useMemo(() => {
    if (!linkedFood) return null;
    return calculateFoodNutrition(
      linkedFood,
      quantity,
      unit,
      oilLevel,
      undefined,
      settings.servingCalibration
    );
  }, [linkedFood, quantity, unit, oilLevel, settings.servingCalibration]);

  const calculatedGrams = useMemo(() => {
    if (!linkedFood) return parseFloat(manualGrams) || 100;
    return calculateGramsForUnit(linkedFood, unit, quantity, settings.servingCalibration);
  }, [linkedFood, unit, quantity, settings.servingCalibration, manualGrams]);

  // Active nutrition to display / save
  const currentNutrition: MacroNutrients & MicroNutrients = useMemo(() => {
    if (!isManualOverride && calculatedNutrition) {
      return calculatedNutrition;
    }
    return {
      ...(item?.nutrition || {}),
      calories: Math.max(0, Math.round(parseFloat(manualCalories) || 0)),
      protein: Math.max(0, Number((parseFloat(manualProtein) || 0).toFixed(1))),
      carbs: Math.max(0, Number((parseFloat(manualCarbs) || 0).toFixed(1))),
      fat: Math.max(0, Number((parseFloat(manualFat) || 0).toFixed(1))),
      fiber: Math.max(0, Number((parseFloat(manualFiber) || 0).toFixed(1))),
    };
  }, [isManualOverride, calculatedNutrition, manualCalories, manualProtein, manualCarbs, manualFat, manualFiber, item]);

  const currentGrams = useMemo(() => {
    if (!isManualOverride && linkedFood) {
      return Math.round(calculatedGrams);
    }
    return Math.max(1, Math.round(parseFloat(manualGrams) || 100));
  }, [isManualOverride, linkedFood, calculatedGrams, manualGrams]);

  if (!item) return null;

  // Handle quantity adjustment
  const handleStepQuantity = (delta: number) => {
    setQuantity((prev) => {
      const next = Number((prev + delta).toFixed(2));
      return Math.max(0.1, next);
    });
  };

  const handleMultiplier = (multiplier: number) => {
    const baseAmount = linkedFood?.defaultServing?.amount || 1;
    setQuantity(Number((baseAmount * multiplier).toFixed(2)));
  };

  // Reset to database nutrition
  const handleResetToDatabase = () => {
    if (calculatedNutrition) {
      setManualCalories(String(calculatedNutrition.calories));
      setManualProtein(String(calculatedNutrition.protein));
      setManualCarbs(String(calculatedNutrition.carbs));
      setManualFat(String(calculatedNutrition.fat));
      setManualFiber(String(calculatedNutrition.fiber));
      setManualGrams(String(Math.round(calculatedGrams)));
    }
    setIsManualOverride(false);
  };

  // Save changes
  const handleSave = async () => {
    const updated: DBMealLogItem = {
      ...item,
      foodName: foodName.trim() || item.foodName,
      dietType: linkedFood ? linkedFood.dietType : dietType,
      mealType,
      quantity,
      unit,
      grams: currentGrams,
      oilLevel: linkedFood?.supportsOilAdjustment || item.oilLevel ? oilLevel : undefined,
      nutrition: currentNutrition,
      loggedAt: loggedAt.trim() || item.loggedAt,
      notes: notes.trim(),
    };

    await updateFoodLog(updated);
    onClose();
  };

  // Copy this food item with current configuration directly to other user's database
  const handleCopyToOtherUser = async () => {
    const itemToCopy: DBMealLogItem = {
      ...item,
      foodName: foodName.trim() || item.foodName,
      dietType: linkedFood ? linkedFood.dietType : dietType,
      mealType,
      quantity,
      unit,
      grams: currentGrams,
      oilLevel: linkedFood?.supportsOilAdjustment || item.oilLevel ? oilLevel : undefined,
      nutrition: currentNutrition,
      loggedAt: loggedAt.trim() || item.loggedAt,
      notes: notes.trim(),
    };

    await copyMealToUser([itemToCopy], otherUserId, item.date, mealType);
    confetti({ particleCount: 50, spread: 55, origin: { y: 0.65 } });
    onClose();
  };

  // Delete handler
  const handleDelete = async () => {
    await deleteFoodLog(item.id);
    onClose();
  };

  const supportsOil = linkedFood?.supportsOilAdjustment || !!item.oilLevel;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Logged Food"
      subtitle={`Modify quantity, meal timing, or nutrition details for ${item.foodName}`}
      maxWidth="2xl"
    >
      <div className="space-y-5 pt-1">
        {/* Top Info Banner: Food Name & Diet Badge */}
        <div className="p-3.5 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span
              className={`w-3 h-3 rounded-full shrink-0 ${
                (linkedFood ? linkedFood.dietType : dietType) === 'VEG'
                  ? 'bg-emerald-500'
                  : (linkedFood ? linkedFood.dietType : dietType) === 'EGG'
                  ? 'bg-amber-500'
                  : 'bg-rose-500'
              }`}
            />
            <div className="min-w-0 flex-1">
              {linkedFood ? (
                <div>
                  <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-base truncate">
                    {item.foodName}
                  </h4>
                  {linkedFood.hindiName && (
                    <span className="text-xs text-slate-400">({linkedFood.hindiName}) • {linkedFood.category}</span>
                  )}
                </div>
              ) : (
                <div>
                  <input
                    type="text"
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    placeholder="Food name"
                    className="w-full font-extrabold text-slate-900 dark:text-slate-100 text-base bg-white dark:bg-slate-900 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-[11px] text-slate-400">Custom Food Entry</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {linkedFood && (
              <span className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-800/40">
                Database Item
              </span>
            )}
            {!linkedFood && (
              <select
                value={dietType}
                onChange={(e) => setDietType(e.target.value as DietType)}
                className="text-xs font-semibold px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              >
                <option value="VEG">Veg</option>
                <option value="EGG">Egg</option>
                <option value="NON-VEG">Non-Veg</option>
              </select>
            )}
          </div>
        </div>

        {/* Meal Category Selection */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
            Meal Section
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { id: 'BREAKFAST', label: 'Breakfast' },
                { id: 'LUNCH', label: 'Lunch' },
                { id: 'TIFFIN', label: 'Tiffin / Snack' },
                { id: 'DINNER', label: 'Dinner' },
              ] as const
            ).map((m) => {
              const active = mealType === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMealType(m.id)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition-all text-center border ${
                    active
                      ? 'bg-blue-600 border-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Portion Calibration: Quantity & Serving Unit */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Quantity & Serving Unit
            </label>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Total Weight: <span className="font-extrabold text-blue-600 dark:text-blue-400">{currentGrams}g</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            {/* Quantity Stepper (6 cols) */}
            <div className="sm:col-span-6 flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => handleStepQuantity(quantity <= 1 ? -0.25 : -1)}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Decrease"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                step="any"
                min="0.1"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(0.1, parseFloat(e.target.value) || 0))}
                className="flex-1 text-center font-extrabold text-base bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleStepQuantity(quantity < 1 ? 0.25 : 1)}
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Increase"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Serving Unit Dropdown (6 cols) */}
            <div className="sm:col-span-6">
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as ServingUnit)}
                className="w-full h-full min-h-[42px] px-3.5 py-2 text-sm font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
              >
                {servingOptions.map((opt) => (
                  <option key={opt.unit} value={opt.unit}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Multiplier Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-semibold text-slate-400 mr-1">Quick scale:</span>
            {[0.5, 1, 1.5, 2, 3].map((mult) => (
              <button
                key={mult}
                type="button"
                onClick={() => handleMultiplier(mult)}
                className="px-2.5 py-1 text-xs font-bold rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-all"
              >
                {mult}x
              </button>
            ))}
          </div>

          {/* Cooking Oil Selector if dish supports it */}
          {supportsOil && (
            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                <span className="flex items-center gap-1">
                  <Droplet className="w-3.5 h-3.5 text-amber-500" />
                  Hostel Cooking Oil Level:
                </span>
                <span className="font-bold text-blue-600 dark:text-blue-400">{oilLevel}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['Low', 'Normal', 'High'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setOilLevel(lvl)}
                    className={`py-1.5 rounded-xl text-xs font-bold transition-all border ${
                      oilLevel === lvl
                        ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {lvl} {lvl === 'Low' ? '(-4g oil)' : lvl === 'High' ? '(+6g oil)' : ''}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live Nutrition Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div>
              <span className="text-xs font-semibold text-slate-400">Total Computed Energy</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-slate-900 dark:text-slate-100">
                  {currentNutrition.calories}
                </span>
                <span className="text-xs font-bold text-orange-500">kcal</span>
                {item.nutrition.calories !== currentNutrition.calories && (
                  <span className="text-xs text-slate-400 line-through">
                    {item.nutrition.calories} kcal
                  </span>
                )}
              </div>
            </div>

            {/* Manual Nutrition Override Toggle */}
            <div className="flex items-center gap-2">
              {isManualOverride && linkedFood && (
                <button
                  type="button"
                  onClick={handleResetToDatabase}
                  className="flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-blue-600 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to Formula</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!isManualOverride && calculatedNutrition) {
                    setManualCalories(String(calculatedNutrition.calories));
                    setManualProtein(String(calculatedNutrition.protein));
                    setManualCarbs(String(calculatedNutrition.carbs));
                    setManualFat(String(calculatedNutrition.fat));
                    setManualFiber(String(calculatedNutrition.fiber));
                    setManualGrams(String(Math.round(calculatedGrams)));
                  }
                  setIsManualOverride(!isManualOverride);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                  isManualOverride
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{isManualOverride ? 'Manual Macros: ON' : 'Customize Macros'}</span>
              </button>
            </div>
          </div>

          {/* Macro Displays or Direct Inputs */}
          {isManualOverride ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
              <div>
                <label className="block text-[10px] uppercase font-bold text-orange-600 dark:text-orange-400 mb-1">
                  Calories
                </label>
                <input
                  type="number"
                  value={manualCalories}
                  onChange={(e) => setManualCalories(e.target.value)}
                  className="w-full text-center font-bold text-sm p-2 rounded-xl bg-orange-50/50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400 mb-1">
                  Protein (g)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={manualProtein}
                  onChange={(e) => setManualProtein(e.target.value)}
                  className="w-full text-center font-bold text-sm p-2 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 mb-1">
                  Carbs (g)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={manualCarbs}
                  onChange={(e) => setManualCarbs(e.target.value)}
                  className="w-full text-center font-bold text-sm p-2 rounded-xl bg-amber-50/50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-purple-600 dark:text-purple-400 mb-1">
                  Fat (g)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={manualFat}
                  onChange={(e) => setManualFat(e.target.value)}
                  className="w-full text-center font-bold text-sm p-2 rounded-xl bg-purple-50/50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                  Fiber (g)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={manualFiber}
                  onChange={(e) => setManualFiber(e.target.value)}
                  className="w-full text-center font-bold text-sm p-2 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/40">
                <div className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400">Protein</div>
                <div className="text-base font-black text-blue-700 dark:text-blue-300 mt-0.5">
                  {currentNutrition.protein}g
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/40">
                <div className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400">Carbs</div>
                <div className="text-base font-black text-amber-700 dark:text-amber-300 mt-0.5">
                  {currentNutrition.carbs}g
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/40">
                <div className="text-[10px] uppercase font-bold text-purple-600 dark:text-purple-400">Fat</div>
                <div className="text-base font-black text-purple-700 dark:text-purple-300 mt-0.5">
                  {currentNutrition.fat}g
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/40">
                <div className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400">Fiber</div>
                <div className="text-base font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {currentNutrition.fiber}g
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Time & Optional Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Logged Time
            </label>
            <input
              type="text"
              value={loggedAt}
              onChange={(e) => setLoggedAt(e.target.value)}
              placeholder="e.g. 01:15 PM"
              className="w-full px-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="sm:col-span-8">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. half portion, canteen special, extra ghee..."
              className="w-full px-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Delete Confirmation Alert if triggered */}
        {showDeleteConfirm && (
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-3 animate-fadeIn">
            <div className="text-xs text-rose-800 dark:text-rose-200 font-semibold">
              Are you sure you want to delete this food item from your diary?
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-2.5 py-1 text-xs font-bold rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-3 py-1 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        )}

        {/* Modal Actions Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          {/* Delete Option */}
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={showDeleteConfirm}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors disabled:opacity-40"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete Item</span>
          </button>

          {/* Quick Copy to Other User & Cancel & Save */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyToOtherUser}
              className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl transition-all shadow-sm active:scale-95 ${
                otherUserId === 'manav'
                  ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/80 hover:bg-emerald-200 border border-emerald-300/60 dark:border-emerald-800/60'
                  : 'text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-950/80 hover:bg-blue-200 border border-blue-300/60 dark:border-blue-800/60'
              }`}
              title={`Copy this food item directly to ${otherUserName}'s database`}
            >
              <UserPlus className="w-4 h-4" />
              <span>Copy to {otherUserName}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-extrabold rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white shadow-md shadow-blue-500/20 transition-all"
            >
              <Save className="w-4 h-4" />
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
