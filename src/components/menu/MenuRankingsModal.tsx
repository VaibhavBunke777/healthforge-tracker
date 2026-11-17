import React, { useState, useMemo } from 'react';
import { Modal } from '../layout/Modal';
import { FoodItem } from '../../types/nutrition';
import { getProteinDensity, getFiberDensity } from '../../utils/nutritionMath';
import { Award, Zap, Shield, Sparkles, Filter } from 'lucide-react';

interface MenuRankingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  foods: FoodItem[];
}

type RankingCategory =
  | 'BEST_PROTEIN'
  | 'BEST_PROTEIN_RATIO'
  | 'HIGHEST_FIBER'
  | 'HIGHEST_CALCIUM'
  | 'HIGHEST_IRON'
  | 'LOW_CALORIE'
  | 'HIGH_CALORIE';

export const MenuRankingsModal: React.FC<MenuRankingsModalProps> = ({
  isOpen,
  onClose,
  foods,
}) => {
  const [activeCategory, setActiveCategory] = useState<RankingCategory>('BEST_PROTEIN');
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'EGG' | 'NON-VEG'>('ALL');

  const categories: { id: RankingCategory; label: string; icon: any; subtitle: string }[] = [
    {
      id: 'BEST_PROTEIN',
      label: 'Top Protein / Serving',
      icon: Award,
      subtitle: 'Highest total protein content per standard hostel serving',
    },
    {
      id: 'BEST_PROTEIN_RATIO',
      label: 'Best Protein Density',
      icon: Zap,
      subtitle: 'Most protein per 100 calories (ideal for fat loss & recomp)',
    },
    {
      id: 'HIGHEST_FIBER',
      label: 'Highest Fiber',
      icon: Shield,
      subtitle: 'Supports gut health, fullness, and steady blood sugar',
    },
    {
      id: 'HIGHEST_CALCIUM',
      label: 'Highest Calcium',
      icon: Sparkles,
      subtitle: 'Bone density, muscular contraction & recovery',
    },
    {
      id: 'HIGHEST_IRON',
      label: 'Highest Iron',
      icon: Award,
      subtitle: 'Cellular oxygenation and energy levels',
    },
    {
      id: 'LOW_CALORIE',
      label: 'Lower Calorie Options',
      icon: Filter,
      subtitle: 'High-volume or lighter options for managing daily deficit',
    },
    {
      id: 'HIGH_CALORIE',
      label: 'Higher Calorie Density',
      icon: Zap,
      subtitle: 'Energy dense foods, snacks and sweets to monitor',
    },
  ];

  const filteredFoods = useMemo(() => {
    return foods.filter((f) => {
      if (dietFilter === 'VEG' && f.dietType !== 'VEG') return false;
      if (dietFilter === 'EGG' && f.dietType === 'NON-VEG') return false;
      if (dietFilter === 'NON-VEG' && f.dietType !== 'NON-VEG') return false;
      return true;
    });
  }, [foods, dietFilter]);

  const rankedItems = useMemo(() => {
    const list = filteredFoods.map((f) => {
      const servingGrams = f.defaultServing.grams;
      const ratio = servingGrams / 100;
      const cal = Math.round(f.per100g.calories * ratio);
      const prot = Number((f.per100g.protein * ratio).toFixed(1));
      const fiber = Number(((f.per100g.fiber || 0) * ratio).toFixed(1));
      const calcium = Math.round((f.per100g.calcium || 0) * ratio);
      const iron = Number(((f.per100g.iron || 0) * ratio).toFixed(1));
      const proteinPer100Kcal = getProteinDensity(prot, cal);
      const fiberPer100Kcal = getFiberDensity(fiber, cal);

      return {
        food: f,
        calories: cal,
        protein: prot,
        fiber,
        calcium,
        iron,
        proteinDensity: proteinPer100Kcal,
        fiberDensity: fiberPer100Kcal,
        servingDesc: `${f.defaultServing.amount} ${f.defaultServing.unit} (~${servingGrams}g)`,
      };
    });

    switch (activeCategory) {
      case 'BEST_PROTEIN':
        return list.sort((a, b) => b.protein - a.protein);
      case 'BEST_PROTEIN_RATIO':
        return list.sort((a, b) => b.proteinDensity - a.proteinDensity);
      case 'HIGHEST_FIBER':
        return list.sort((a, b) => b.fiber - a.fiber);
      case 'HIGHEST_CALCIUM':
        return list.sort((a, b) => b.calcium - a.calcium);
      case 'HIGHEST_IRON':
        return list.sort((a, b) => b.iron - a.iron);
      case 'LOW_CALORIE':
        return list.sort((a, b) => a.calories - b.calories);
      case 'HIGH_CALORIE':
        return list.sort((a, b) => b.calories - a.calories);
      default:
        return list;
    }
  }, [filteredFoods, activeCategory]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Hostel Menu Nutrition Rankings"
      subtitle="Data-driven nutritional comparisons of hostel items"
      maxWidth="3xl"
    >
      <div className="space-y-4">
        {/* Diet filter chips */}
        <div className="flex items-center gap-2 text-xs">
          <span className="font-bold text-slate-400">Diet Filter:</span>
          {(['ALL', 'VEG', 'EGG', 'NON-VEG'] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDietFilter(d)}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                dietFilter === d
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        {/* Categories scroll row */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((c) => {
            const Icon = c.icon;
            const isActive = activeCategory === c.id;
            return (
              <button
                key={c.id}
                onClick={() => setActiveCategory(c.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>

        {/* Current Category Explainer */}
        <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40 text-xs text-blue-900 dark:text-blue-200">
          <span className="font-bold">
            {categories.find((c) => c.id === activeCategory)?.label}:
          </span>{' '}
          {categories.find((c) => c.id === activeCategory)?.subtitle}
        </div>

        {/* Ranked Items Table */}
        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-y-auto max-h-[400px] divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900/40">
          {rankedItems.slice(0, 15).map((item, index) => (
            <div
              key={item.food.id}
              className="p-3 sm:p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 text-center font-extrabold text-sm text-slate-400">
                  #{index + 1}
                </span>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        item.food.dietType === 'VEG'
                          ? 'bg-emerald-500'
                          : item.food.dietType === 'EGG'
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                    />
                    <span className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {item.food.name}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Portion: {item.servingDesc}
                  </div>
                </div>
              </div>

              {/* Stat Highlight */}
              <div className="text-right shrink-0">
                {activeCategory === 'BEST_PROTEIN' && (
                  <div>
                    <div className="text-sm font-extrabold text-blue-600 dark:text-blue-400">
                      {item.protein}g Protein
                    </div>
                    <div className="text-[11px] text-slate-400">{item.calories} kcal</div>
                  </div>
                )}
                {activeCategory === 'BEST_PROTEIN_RATIO' && (
                  <div>
                    <div className="text-sm font-extrabold text-blue-600 dark:text-blue-400">
                      {item.proteinDensity}g / 100 kcal
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {item.protein}g P • {item.calories} kcal
                    </div>
                  </div>
                )}
                {activeCategory === 'HIGHEST_FIBER' && (
                  <div>
                    <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                      {item.fiber}g Fiber
                    </div>
                    <div className="text-[11px] text-slate-400">{item.calories} kcal</div>
                  </div>
                )}
                {activeCategory === 'HIGHEST_CALCIUM' && (
                  <div>
                    <div className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                      {item.calcium} mg
                    </div>
                    <div className="text-[11px] text-slate-400">{item.protein}g protein</div>
                  </div>
                )}
                {activeCategory === 'HIGHEST_IRON' && (
                  <div>
                    <div className="text-sm font-extrabold text-amber-600 dark:text-amber-400">
                      {item.iron} mg
                    </div>
                    <div className="text-[11px] text-slate-400">{item.protein}g protein</div>
                  </div>
                )}
                {activeCategory === 'LOW_CALORIE' && (
                  <div>
                    <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                      {item.calories} kcal
                    </div>
                    <div className="text-[11px] text-slate-400">{item.protein}g protein</div>
                  </div>
                )}
                {activeCategory === 'HIGH_CALORIE' && (
                  <div>
                    <div className="text-sm font-extrabold text-orange-600 dark:text-orange-400">
                      {item.calories} kcal
                    </div>
                    <div className="text-[11px] text-slate-400">{item.protein}g protein</div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};
