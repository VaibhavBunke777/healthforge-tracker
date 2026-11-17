import React, { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { aggregateNutrition, STANDARD_RDAS } from '../../utils/nutritionMath';
import { formatDisplayDate } from '../../utils/dateUtils';
import { Pill, ShieldCheck, Info, Sparkles, PieChart, Apple, CheckCircle2 } from 'lucide-react';

export const MicronutrientsView: React.FC = () => {
  const { activeDate, currentDayMealLogs, allFoods } = useApp();

  const dayTotals = aggregateNutrition(currentDayMealLogs);

  // Group logged items into food quality categories
  const qualityBreakdown = useMemo(() => {
    const counts: Record<string, number> = {
      Protein: 0,
      Vegetable: 0,
      Fruit: 0,
      Legume: 0,
      Dairy: 0,
      'Whole Grain': 0,
      'Processed/Sweet/Fried': 0,
    };

    currentDayMealLogs.forEach((item) => {
      const food = allFoods.find((f) => f.id === item.foodId);
      const cat = food?.foodQualityCategory || 'Whole Grain';
      if (counts[cat] !== undefined) {
        counts[cat] += 1;
      }
    });

    return counts;
  }, [currentDayMealLogs, allFoods]);

  const microEntries = [
    { key: 'calcium', label: 'Calcium', unit: 'mg', value: dayTotals.calcium || 0, rda: 1000 },
    { key: 'iron', label: 'Iron', unit: 'mg', value: dayTotals.iron || 0, rda: 17 },
    { key: 'magnesium', label: 'Magnesium', unit: 'mg', value: dayTotals.magnesium || 0, rda: 350 },
    { key: 'potassium', label: 'Potassium', unit: 'mg', value: dayTotals.potassium || 0, rda: 3500 },
    { key: 'sodium', label: 'Sodium', unit: 'mg', value: dayTotals.sodium || 0, rda: 2000 },
    { key: 'zinc', label: 'Zinc', unit: 'mg', value: dayTotals.zinc || 0, rda: 12 },
    { key: 'phosphorus', label: 'Phosphorus', unit: 'mg', value: dayTotals.phosphorus || 0, rda: 700 },
    { key: 'vitaminA', label: 'Vitamin A', unit: 'µg', value: dayTotals.vitaminA || 0, rda: 900 },
    { key: 'vitaminC', label: 'Vitamin C', unit: 'mg', value: dayTotals.vitaminC || 0, rda: 80 },
    { key: 'vitaminD', label: 'Vitamin D', unit: 'µg', value: dayTotals.vitaminD || 0, rda: 15 },
    { key: 'vitaminB12', label: 'Vitamin B12', unit: 'µg', value: dayTotals.vitaminB12 || 0, rda: 2.5 },
    { key: 'folate', label: 'Folate (B9)', unit: 'µg', value: dayTotals.folate || 0, rda: 300 },
  ];

  const getStatusBadge = (value: number, rda: number) => {
    const pct = Math.round((value / rda) * 100);
    if (pct < 50) return { label: 'Low', color: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' };
    if (pct < 80) return { label: 'Moderate', color: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' };
    if (pct <= 140) return { label: 'Good', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' };
    return { label: 'High', color: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' };
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Header & Disclaimer */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Nutritional Density & Wellness
          </span>
          <span className="text-slate-300 dark:text-slate-700">•</span>
          <span className="text-xs font-semibold text-slate-500">
            {formatDisplayDate(activeDate)}
          </span>
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          Micronutrient Profile & Food Quality
        </h2>

        {/* Clear non-medical disclaimer required by Section 36 */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
          <p>
            <span className="font-bold text-slate-800 dark:text-slate-200">Note:</span> These values are approximate nutritional indicators derived from standard Indian food tables and recipe estimations. They are designed for general wellness tracking and are not intended for medical diagnosis or clinical prescription.
          </p>
        </div>
      </div>

      {/* Food Quality Diversity Categories (Section 38) */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Apple className="w-4 h-4 text-emerald-500" />
            <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
              Daily Food Diversity & Quality
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            Neutral Classification
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {Object.entries(qualityBreakdown).map(([cat, count]) => (
            <div
              key={cat}
              className={`p-3 rounded-2xl border text-center transition-all ${
                count > 0
                  ? 'bg-blue-50/50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/40 text-blue-950 dark:text-blue-200'
                  : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200/50 dark:border-slate-700/50 text-slate-400'
              }`}
            >
              <div className="text-lg font-black">{count}</div>
              <div className="text-[11px] font-bold mt-0.5 truncate">{cat}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Micronutrients Grid vs Reference RDAs */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Pill className="w-4 h-4 text-purple-500" />
            <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
              Vitamins & Essential Minerals vs Daily Reference (RDA)
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {microEntries.map((m) => {
            const pct = Math.min(200, Math.round((m.value / m.rda) * 100));
            const status = getStatusBadge(m.value, m.rda);

            return (
              <div
                key={m.key}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-800 dark:text-slate-200">
                    {m.label}
                  </span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider ${status.color}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                    {m.value}{' '}
                    <span className="text-xs font-normal text-slate-500">{m.unit}</span>
                  </span>
                  <span className="text-slate-400 font-medium">
                    RDA: {m.rda} {m.unit} ({pct}%)
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      pct < 50
                        ? 'bg-amber-500'
                        : pct <= 120
                        ? 'bg-emerald-500'
                        : 'bg-purple-500'
                    }`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
