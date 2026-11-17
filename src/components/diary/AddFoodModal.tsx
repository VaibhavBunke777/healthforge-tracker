import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Modal } from '../layout/Modal';
import { FoodItem, MealType, ServingUnit, DietType } from '../../types/nutrition';
import { calculateFoodNutrition, calculateGramsForUnit } from '../../utils/nutritionMath';
import {
  Search,
  Heart,
  Plus,
  Minus,
  Check,
  Flame,
  Dna,
  Wheat,
  Droplet,
  Info,
  SlidersHorizontal,
} from 'lucide-react';

interface AddFoodModalProps {
  isOpen: boolean;
  onClose: () => void;
  mealType: MealType;
}

export const AddFoodModal: React.FC<AddFoodModalProps> = ({ isOpen, onClose, mealType }) => {
  const { allFoods, addFoodLog, settings, toggleFavoriteFood } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'EGG' | 'NON-VEG'>('ALL');
  const [hostelOnly, setHostelOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  // Selected food for portioning
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [unit, setUnit] = useState<ServingUnit>('piece');
  const [oilLevel, setOilLevel] = useState<'Low' | 'Normal' | 'High'>('Normal');
  const [showRecipeDetails, setShowRecipeDetails] = useState(false);

  // Reset or select first when opened
  const handleSelectFood = (food: FoodItem) => {
    setSelectedFood(food);
    setQuantity(food.defaultServing?.amount || 1);
    setUnit(food.defaultServing?.unit || 'piece');
    setOilLevel('Normal');
    setShowRecipeDetails(false);
  };

  // Filtered foods
  const filteredFoods = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allFoods.filter((f) => {
      // Diet filter
      if (dietFilter === 'VEG' && f.dietType !== 'VEG') return false;
      if (dietFilter === 'EGG' && f.dietType === 'NON-VEG') return false;
      if (dietFilter === 'NON-VEG' && f.dietType !== 'NON-VEG') return false;

      // Hostel only
      if (hostelOnly && !f.isHostelMenu) return false;

      // Favorites only
      if (favoritesOnly && !settings.favoriteFoods.includes(f.id)) return false;

      // Search query (fuzzy matches name, hindiName, category, aliases)
      if (query) {
        const matchesName = f.name.toLowerCase().includes(query);
        const matchesHindi = f.hindiName?.toLowerCase().includes(query);
        const matchesCategory = f.category.toLowerCase().includes(query);
        const matchesAliases = f.aliases?.some((a) => a.toLowerCase().includes(query));
        if (!matchesName && !matchesHindi && !matchesCategory && !matchesAliases) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => {
      // Prioritize favorites
      const aFav = settings.favoriteFoods.includes(a.id);
      const bFav = settings.favoriteFoods.includes(b.id);
      if (aFav && !bFav) return -1;
      if (!aFav && bFav) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [allFoods, searchQuery, dietFilter, hostelOnly, favoritesOnly, settings.favoriteFoods]);

  // Live computed nutrition for selected food
  const liveNutrition = useMemo(() => {
    if (!selectedFood) return null;
    return calculateFoodNutrition(
      selectedFood,
      quantity,
      unit,
      oilLevel,
      undefined,
      settings.servingCalibration
    );
  }, [selectedFood, quantity, unit, oilLevel, settings.servingCalibration]);

  const liveGrams = useMemo(() => {
    if (!selectedFood) return 0;
    return calculateGramsForUnit(selectedFood, unit, quantity, settings.servingCalibration);
  }, [selectedFood, unit, quantity, settings.servingCalibration]);

  const handleAdd = async () => {
    if (!selectedFood || !liveNutrition) return;

    await addFoodLog({
      foodId: selectedFood.id,
      foodName: selectedFood.name,
      dietType: selectedFood.dietType,
      mealType: mealType,
      quantity,
      unit,
      grams: Math.round(liveGrams),
      oilLevel,
      nutrition: liveNutrition,
      loggedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Log Food — ${mealType.charAt(0) + mealType.slice(1).toLowerCase()}`}
      subtitle="Search database or select from hostel menu items"
      maxWidth="3xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Left Column: Search & List (7 cols) */}
        <div className="md:col-span-7 flex flex-col space-y-3">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search dal, roti, egg, paneer, sprouts..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100"
              autoFocus
            />
          </div>

          {/* Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(['ALL', 'VEG', 'EGG', 'NON-VEG'] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDietFilter(d)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                  dietFilter === d
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {d === 'ALL' ? 'All Diets' : d}
              </button>
            ))}

            <button
              onClick={() => setHostelOnly(!hostelOnly)}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                hostelOnly
                  ? 'bg-amber-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Hostel Menu
            </button>

            <button
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold transition-all ${
                favoritesOnly
                  ? 'bg-rose-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Heart className="w-3 h-3 fill-rose-500 text-rose-500" />
              <span>Favorites</span>
            </button>
          </div>

          {/* Foods list */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-y-auto max-h-[360px] divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900/40">
            {filteredFoods.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">
                No food items match your search.
              </div>
            ) : (
              filteredFoods.map((f) => {
                const isSelected = selectedFood?.id === f.id;
                const isFav = settings.favoriteFoods.includes(f.id);
                return (
                  <div
                    key={f.id}
                    onClick={() => handleSelectFood(f)}
                    className={`flex items-center justify-between p-3 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-blue-50 dark:bg-blue-950/40 border-l-4 border-blue-600'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex-1 min-w-0 pr-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            f.dietType === 'VEG'
                              ? 'bg-emerald-500'
                              : f.dietType === 'EGG'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                        />
                        <span className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate">
                          {f.name}
                        </span>
                        {f.hindiName && (
                          <span className="text-xs text-slate-400 truncate">
                            ({f.hindiName})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          {Math.round((f.per100g.calories * f.defaultServing.grams) / 100)} kcal
                        </span>
                        <span>•</span>
                        <span className="text-blue-600 dark:text-blue-400 font-semibold">
                          {((f.per100g.protein * f.defaultServing.grams) / 100).toFixed(1)}g P
                        </span>
                        <span>•</span>
                        <span>{f.defaultServing.amount} {f.defaultServing.unit}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavoriteFood(f.id);
                      }}
                      className="p-1.5 text-slate-300 hover:text-rose-500 transition-colors"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isFav ? 'fill-rose-500 text-rose-500' : ''
                        }`}
                      />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Portioning & Nutrition Summary (5 cols) */}
        <div className="md:col-span-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between">
          {selectedFood && liveNutrition ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Portion Calibration
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                    {selectedFood.confidence} Confidence
                  </span>
                </div>
                <h4 className="font-bold text-base text-slate-900 dark:text-slate-100 mt-1">
                  {selectedFood.name}
                </h4>
              </div>

              {/* Quantity Stepper & Unit Selector */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Quantity & Serving Unit
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-1 shadow-sm">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(0.25, Number((quantity - (quantity <= 1 ? 0.25 : 1)).toFixed(2))))}
                      className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      step="any"
                      min="0.1"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(0.1, parseFloat(e.target.value) || 0))}
                      className="w-14 text-center font-bold text-sm bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity(Number((quantity + (quantity < 1 ? 0.25 : 1)).toFixed(2)))}
                      className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as ServingUnit)}
                    className="flex-1 px-3 py-2 text-sm font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
                  >
                    {selectedFood.servingOptions.map((opt) => (
                      <option key={opt.unit} value={opt.unit}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium pl-1">
                  Estimated weight: <span className="font-bold text-slate-700 dark:text-slate-200">{Math.round(liveGrams)}g</span>
                </div>
              </div>

              {/* Cooking Oil Slider if dish supports it */}
              {selectedFood.supportsOilAdjustment && (
                <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <span className="flex items-center gap-1">
                      <Droplet className="w-3.5 h-3.5 text-amber-500" />
                      Hostel Oil Level:
                    </span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">{oilLevel}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {(['Low', 'Normal', 'High'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setOilLevel(lvl)}
                        className={`py-1 rounded-lg text-xs font-bold transition-all ${
                          oilLevel === lvl
                            ? 'bg-amber-500 text-white shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Live Nutrition Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
                <div className="flex items-baseline justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-xs font-semibold text-slate-500">Total Calories</span>
                  <span className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                    {liveNutrition.calories} <span className="text-sm font-normal text-slate-500">kcal</span>
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40">
                    <div className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400">Protein</div>
                    <div className="text-sm font-extrabold text-blue-700 dark:text-blue-300 mt-0.5">{liveNutrition.protein}g</div>
                  </div>
                  <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40">
                    <div className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400">Carbs</div>
                    <div className="text-sm font-extrabold text-amber-700 dark:text-amber-300 mt-0.5">{liveNutrition.carbs}g</div>
                  </div>
                  <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40">
                    <div className="text-[10px] uppercase font-bold text-purple-600 dark:text-purple-400">Fat</div>
                    <div className="text-sm font-extrabold text-purple-700 dark:text-purple-300 mt-0.5">{liveNutrition.fat}g</div>
                  </div>
                  <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
                    <div className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400">Fiber</div>
                    <div className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">{liveNutrition.fiber}g</div>
                  </div>
                </div>

                {/* Recipe transparency toggle */}
                {selectedFood.recipeExplanation && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowRecipeDetails(!showRecipeDetails)}
                      className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <Info className="w-3.5 h-3.5" />
                      <span>{showRecipeDetails ? 'Hide calculation details' : 'How is this calculated?'}</span>
                    </button>
                    {showRecipeDetails && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed bg-slate-50 dark:bg-slate-800 p-2 rounded-lg">
                        {selectedFood.recipeExplanation}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Submit Button */}
              <button
                type="button"
                onClick={handleAdd}
                className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-sm shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Add to {mealType.charAt(0) + mealType.slice(1).toLowerCase()}</span>
              </button>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
              <SlidersHorizontal className="w-10 h-10 mb-2 stroke-1" />
              <p className="text-sm font-semibold">Select a food from the left list to calibrate portion and log.</p>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
