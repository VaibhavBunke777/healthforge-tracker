import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { FoodItem, ServingUnit } from '../../types/nutrition';
import { calculateFoodNutrition, getProteinDensity } from '../../utils/nutritionMath';
import { Modal } from '../layout/Modal';
import {
  Database,
  Search,
  Plus,
  Heart,
  SlidersHorizontal,
  Flame,
  Info,
  Check,
  Edit2,
  Save,
} from 'lucide-react';

export const FoodDatabaseView: React.FC = () => {
  const { allFoods, saveCustomFood, toggleFavoriteFood, settings } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'EGG' | 'NON-VEG'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // Selected food for profile modal
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [customServingQty, setCustomServingQty] = useState<number>(1);
  const [customServingUnit, setCustomServingUnit] = useState<ServingUnit>('piece');

  // Edit estimate mode (Section 60)
  const [isEditingEstimate, setIsEditingEstimate] = useState(false);
  const [editCalories, setEditCalories] = useState('');
  const [editProtein, setEditProtein] = useState('');
  const [editCarbs, setEditCarbs] = useState('');
  const [editFat, setEditFat] = useState('');

  // Add Custom Food Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodCategory, setNewFoodCategory] = useState<any>('Custom');
  const [newFoodDiet, setNewFoodDiet] = useState<'VEG' | 'EGG' | 'NON-VEG'>('VEG');
  const [newFoodCal, setNewFoodCal] = useState('');
  const [newFoodProt, setNewFoodProt] = useState('');
  const [newFoodCarb, setNewFoodCarb] = useState('');
  const [newFoodFat, setNewFoodFat] = useState('');
  const [newFoodFiber, setNewFoodFiber] = useState('');

  const categories = [
    'ALL',
    'Dal',
    'Sabzi',
    'Paneer',
    'Egg',
    'Chicken',
    'Rice',
    'Bread/Roti',
    'Breakfast',
    'Snack/Tiffin',
    'Dessert',
    'Beverage',
    'Dairy',
    'Fruit',
    'Salad/Side',
    'Condiment',
    'Supplement',
    'Custom',
  ];

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allFoods.filter((f) => {
      if (dietFilter === 'VEG' && f.dietType !== 'VEG') return false;
      if (dietFilter === 'EGG' && f.dietType === 'NON-VEG') return false;
      if (dietFilter === 'NON-VEG' && f.dietType !== 'NON-VEG') return false;

      if (categoryFilter !== 'ALL' && f.category !== categoryFilter) return false;

      if (q) {
        const matchesName = f.name.toLowerCase().includes(q);
        const matchesHindi = f.hindiName?.toLowerCase().includes(q);
        const matchesCategory = f.category.toLowerCase().includes(q);
        const matchesAliases = f.aliases?.some((a) => a.toLowerCase().includes(q));
        if (!matchesName && !matchesHindi && !matchesCategory && !matchesAliases) return false;
      }

      return true;
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [allFoods, searchQuery, dietFilter, categoryFilter]);

  const openFoodProfile = (food: FoodItem) => {
    setSelectedFood(food);
    setCustomServingQty(food.defaultServing.amount);
    setCustomServingUnit(food.defaultServing.unit);
    setIsEditingEstimate(false);
    setEditCalories(String(food.customizedPer100g?.calories || food.per100g.calories));
    setEditProtein(String(food.customizedPer100g?.protein || food.per100g.protein));
    setEditCarbs(String(food.customizedPer100g?.carbs || food.per100g.carbs));
    setEditFat(String(food.customizedPer100g?.fat || food.per100g.fat));
  };

  const computedProfileNutrition = useMemo(() => {
    if (!selectedFood) return null;
    return calculateFoodNutrition(
      selectedFood,
      customServingQty,
      customServingUnit,
      'Normal',
      undefined,
      settings.servingCalibration
    );
  }, [selectedFood, customServingQty, customServingUnit, settings.servingCalibration]);

  const handleSaveEditedEstimate = async () => {
    if (!selectedFood) return;

    const updated: FoodItem = {
      ...selectedFood,
      customizedPer100g: {
        calories: parseFloat(editCalories) || selectedFood.per100g.calories,
        protein: parseFloat(editProtein) || selectedFood.per100g.protein,
        carbs: parseFloat(editCarbs) || selectedFood.per100g.carbs,
        fat: parseFloat(editFat) || selectedFood.per100g.fat,
      },
    };

    await saveCustomFood(updated);
    setSelectedFood(updated);
    setIsEditingEstimate(false);
  };

  const handleCreateCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();

    const cal = parseFloat(newFoodCal) || 0;
    const p = parseFloat(newFoodProt) || 0;
    const c = parseFloat(newFoodCarb) || 0;
    const f = parseFloat(newFoodFat) || 0;
    const fib = parseFloat(newFoodFiber) || 0;

    const customItem: FoodItem = {
      id: `custom_${Date.now()}`,
      name: newFoodName.trim(),
      category: newFoodCategory,
      dietType: newFoodDiet,
      mealTypes: ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'],
      isHostelMenu: false,
      isCustom: true,
      confidence: 'High',
      defaultServing: { amount: 1, unit: 'serving', grams: 100 },
      servingOptions: [
        { unit: 'serving', label: '1 serving (100g)', grams: 100 },
        { unit: 'g', label: 'Grams', grams: 1 },
      ],
      per100g: {
        calories: cal,
        protein: p,
        carbs: c,
        fat: f,
        fiber: fib,
      },
    };

    await saveCustomFood(customItem);
    setCreateModalOpen(false);
    setNewFoodName('');
    setNewFoodCal('');
    setNewFoodProt('');
    setNewFoodCarb('');
    setNewFoodFat('');
    setNewFoodFiber('');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Hostel Food & Nutrition Database
            </span>
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className="text-xs font-semibold text-slate-500">
              {allFoods.length} Indexed Foods
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
            Nutrition Database & Custom Foods
          </h2>
        </div>

        <button
          onClick={() => setCreateModalOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Add Custom Food</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search foods, ingredients, dishes (e.g. paneer, dal, soya, egg)..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Diet Chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {(['ALL', 'VEG', 'EGG', 'NON-VEG'] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDietFilter(d)}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                dietFilter === d
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {d === 'ALL' ? 'All Diets' : d}
            </button>
          ))}
        </div>

        {/* Category Chips Scroll */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-lg font-semibold shrink-0 transition-all ${
                categoryFilter === cat
                  ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Foods Grid / Table */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredFoods.map((f) => {
          const isFav = settings.favoriteFoods.includes(f.id);
          const perServingCal = Math.round((f.per100g.calories * f.defaultServing.grams) / 100);
          const perServingProt = ((f.per100g.protein * f.defaultServing.grams) / 100).toFixed(1);

          return (
            <div
              key={f.id}
              onClick={() => openFoodProfile(f)}
              className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:border-blue-400 dark:hover:border-blue-700 transition-all cursor-pointer flex flex-col justify-between space-y-3 group"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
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
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100 truncate">
                        {f.name}
                      </h4>
                    </div>
                    {f.hindiName && (
                      <span className="text-xs text-slate-400 truncate block mt-0.5">
                        {f.hindiName}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavoriteFood(f.id);
                    }}
                    className="p-1 text-slate-300 hover:text-rose-500 transition-colors"
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                  </button>
                </div>

                <div className="text-xs text-slate-500 mt-2">
                  Serving: {f.defaultServing.amount} {f.defaultServing.unit} (~{f.defaultServing.grams}g)
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-center mt-3">
                  <div className="p-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/30">
                    <div className="text-[9px] font-bold text-orange-600 dark:text-orange-400 uppercase">Kcal</div>
                    <div className="text-xs font-black text-slate-800 dark:text-slate-200 mt-0.5">{perServingCal}</div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/30">
                    <div className="text-[9px] font-bold text-blue-600 dark:text-blue-400 uppercase">Prot</div>
                    <div className="text-xs font-black text-blue-700 dark:text-blue-300 mt-0.5">{perServingProt}g</div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/30">
                    <div className="text-[9px] font-bold text-amber-600 dark:text-amber-400 uppercase">Carb</div>
                    <div className="text-xs font-black text-slate-800 dark:text-slate-200 mt-0.5">
                      {((f.per100g.carbs * f.defaultServing.grams) / 100).toFixed(0)}g
                    </div>
                  </div>
                  <div className="p-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/30">
                    <div className="text-[9px] font-bold text-purple-600 dark:text-purple-400 uppercase">Fat</div>
                    <div className="text-xs font-black text-slate-800 dark:text-slate-200 mt-0.5">
                      {((f.per100g.fat * f.defaultServing.grams) / 100).toFixed(0)}g
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                <span>{f.category}</span>
                <span className="font-semibold text-blue-600 dark:text-blue-400 group-hover:underline">
                  View Profile →
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Food Profile Modal (Section 40) */}
      {selectedFood && computedProfileNutrition && (
        <Modal
          isOpen={!!selectedFood}
          onClose={() => setSelectedFood(null)}
          title={selectedFood.name}
          subtitle={`${selectedFood.category} • ${selectedFood.dietType} • ${selectedFood.confidence} Confidence`}
          maxWidth="2xl"
        >
          <div className="space-y-4 pt-1">
            {/* Serving scaler */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Dynamic Serving Scaler:
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  value={customServingQty}
                  onChange={(e) => setCustomServingQty(Math.max(0.1, parseFloat(e.target.value) || 1))}
                  className="w-16 px-2 py-1.5 text-xs font-bold text-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
                <select
                  value={customServingUnit}
                  onChange={(e) => setCustomServingUnit(e.target.value as ServingUnit)}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {selectedFood.servingOptions.map((opt) => (
                    <option key={opt.unit} value={opt.unit}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Scaled Macro Display */}
            <div className="grid grid-cols-4 gap-2.5 text-center">
              <div className="p-3 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200/60 dark:border-orange-900/40">
                <span className="text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase">Calories</span>
                <div className="text-xl font-black text-slate-900 dark:text-slate-100 mt-0.5">
                  {computedProfileNutrition.calories}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/40">
                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase">Protein</span>
                <div className="text-xl font-black text-blue-700 dark:text-blue-300 mt-0.5">
                  {computedProfileNutrition.protein}g
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/40">
                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase">Carbs</span>
                <div className="text-xl font-black text-slate-900 dark:text-slate-100 mt-0.5">
                  {computedProfileNutrition.carbs}g
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200/60 dark:border-purple-900/40">
                <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 uppercase">Fat</span>
                <div className="text-xl font-black text-slate-900 dark:text-slate-100 mt-0.5">
                  {computedProfileNutrition.fat}g
                </div>
              </div>
            </div>

            {/* Micronutrients breakdown */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-2">
              <span className="text-xs font-extrabold uppercase text-slate-700 dark:text-slate-300">
                Minerals & Key Micros in this Portion:
              </span>
              <div className="grid grid-cols-3 gap-2 text-xs text-slate-600 dark:text-slate-400">
                <div>Calcium: <span className="font-bold text-slate-800 dark:text-slate-200">{computedProfileNutrition.calcium || 0} mg</span></div>
                <div>Iron: <span className="font-bold text-slate-800 dark:text-slate-200">{computedProfileNutrition.iron || 0} mg</span></div>
                <div>Potassium: <span className="font-bold text-slate-800 dark:text-slate-200">{computedProfileNutrition.potassium || 0} mg</span></div>
                <div>Magnesium: <span className="font-bold text-slate-800 dark:text-slate-200">{computedProfileNutrition.magnesium || 0} mg</span></div>
                <div>Sodium: <span className="font-bold text-slate-800 dark:text-slate-200">{computedProfileNutrition.sodium || 0} mg</span></div>
                <div>Fiber: <span className="font-bold text-slate-800 dark:text-slate-200">{computedProfileNutrition.fiber || 0} g</span></div>
              </div>
            </div>

            {/* Recipe Transparency (Section 35) */}
            {selectedFood.recipeExplanation && (
              <div className="p-3.5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 space-y-1 text-xs">
                <div className="font-bold text-blue-900 dark:text-blue-200">How is this estimate calculated?</div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  {selectedFood.recipeExplanation}
                </p>
              </div>
            )}

            {/* Section 60: Edit Estimate Mode */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              {!isEditingEstimate ? (
                <button
                  type="button"
                  onClick={() => setIsEditingEstimate(true)}
                  className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-blue-600 transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Customize / Edit Nutrition Estimate for My Hostel</span>
                </button>
              ) : (
                <div className="space-y-3 bg-slate-50 dark:bg-slate-800/80 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Adjust Per 100g Estimate:
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <input
                      type="number"
                      placeholder="Kcal"
                      value={editCalories}
                      onChange={(e) => setEditCalories(e.target.value)}
                      className="px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-center font-bold"
                    />
                    <input
                      type="number"
                      placeholder="Protein"
                      value={editProtein}
                      onChange={(e) => setEditProtein(e.target.value)}
                      className="px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-center font-bold"
                    />
                    <input
                      type="number"
                      placeholder="Carbs"
                      value={editCarbs}
                      onChange={(e) => setEditCarbs(e.target.value)}
                      className="px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-center font-bold"
                    />
                    <input
                      type="number"
                      placeholder="Fat"
                      value={editFat}
                      onChange={(e) => setEditFat(e.target.value)}
                      className="px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-center font-bold"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingEstimate(false)}
                      className="px-3 py-1 text-xs font-semibold text-slate-500"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEditedEstimate}
                      className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold"
                    >
                      Save Custom Estimate
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Add Custom Food Modal */}
      {createModalOpen && (
        <Modal
          isOpen={createModalOpen}
          onClose={() => setCreateModalOpen(false)}
          title="Create Custom Food Item"
          subtitle="Add your personal brand supplement or homemade meal"
          maxWidth="md"
        >
          <form onSubmit={handleCreateCustomFood} className="space-y-4 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Food Name *
              </label>
              <input
                type="text"
                required
                value={newFoodName}
                onChange={(e) => setNewFoodName(e.target.value)}
                placeholder="e.g. Amul Chocolate Whey"
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  value={newFoodCategory}
                  onChange={(e) => setNewFoodCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  <option value="Supplement">Supplement</option>
                  <option value="Dairy">Dairy</option>
                  <option value="Breakfast">Breakfast</option>
                  <option value="Snack/Tiffin">Snack</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Diet Type
                </label>
                <select
                  value={newFoodDiet}
                  onChange={(e) => setNewFoodDiet(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  <option value="VEG">Vegetarian</option>
                  <option value="EGG">Egg</option>
                  <option value="NON-VEG">Non-Veg</option>
                </select>
              </div>
            </div>

            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 pt-1">
              Per 100 Grams Values
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Calories (kcal) *
                </label>
                <input
                  type="number"
                  required
                  value={newFoodCal}
                  onChange={(e) => setNewFoodCal(e.target.value)}
                  placeholder="380"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">
                  Protein (g) *
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={newFoodProt}
                  onChange={(e) => setNewFoodProt(e.target.value)}
                  placeholder="75"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1">
                  Carbs (g)
                </label>
                <input
                  type="number"
                  step="any"
                  value={newFoodCarb}
                  onChange={(e) => setNewFoodCarb(e.target.value)}
                  placeholder="10"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-purple-600 dark:text-purple-400 mb-1">
                  Fat (g)
                </label>
                <input
                  type="number"
                  step="any"
                  value={newFoodFat}
                  onChange={(e) => setNewFoodFat(e.target.value)}
                  placeholder="4"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            <div className="pt-3">
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20"
              >
                Save to Database
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
