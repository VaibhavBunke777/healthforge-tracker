import React, { useState } from 'react';
import { Modal } from '../layout/Modal';
import { useApp } from '../../context/AppContext';
import { MealType } from '../../types/nutrition';
import { Plus } from 'lucide-react';

interface QuickAddCustomModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultMeal?: MealType;
}

export const QuickAddCustomModal: React.FC<QuickAddCustomModalProps> = ({
  isOpen,
  onClose,
  defaultMeal = 'LUNCH',
}) => {
  const { addFoodLog } = useApp();
  const [mealType, setMealType] = useState<MealType>(defaultMeal);
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cal = parseFloat(calories) || 0;
    const p = parseFloat(protein) || 0;
    const c = parseFloat(carbs) || 0;
    const f = parseFloat(fat) || 0;
    const fib = parseFloat(fiber) || 0;

    await addFoodLog({
      foodId: `custom_direct_${Date.now()}`,
      foodName: name.trim() || 'Quick Food Entry',
      dietType: 'VEG',
      mealType,
      quantity: 1,
      unit: 'serving',
      grams: 100,
      nutrition: {
        calories: Math.round(cal),
        protein: Number(p.toFixed(1)),
        carbs: Number(c.toFixed(1)),
        fat: Number(f.toFixed(1)),
        fiber: Number(fib.toFixed(1)),
      },
      loggedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Quick Macro Log"
      subtitle="Directly enter calories and macros for untracked food"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-1">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Food Name / Note
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Canteen Cutlet / Juice"
            className="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Meal
            </label>
            <select
              value={mealType}
              onChange={(e) => setMealType(e.target.value as MealType)}
              className="w-full px-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            >
              <option value="BREAKFAST">Breakfast</option>
              <option value="LUNCH">Lunch</option>
              <option value="TIFFIN">Tiffin</option>
              <option value="DINNER">Dinner</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Calories (kcal) *
            </label>
            <input
              type="number"
              required
              min="0"
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              placeholder="e.g. 350"
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100 font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          <div>
            <label className="block text-[11px] font-semibold text-blue-600 dark:text-blue-400 mb-1">
              Protein (g)
            </label>
            <input
              type="number"
              step="any"
              min="0"
              value={protein}
              onChange={(e) => setProtein(e.target.value)}
              placeholder="0"
              className="w-full px-2.5 py-2 text-sm text-center rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-amber-600 dark:text-amber-400 mb-1">
              Carbs (g)
            </label>
            <input
              type="number"
              step="any"
              min="0"
              value={carbs}
              onChange={(e) => setCarbs(e.target.value)}
              placeholder="0"
              className="w-full px-2.5 py-2 text-sm text-center rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-purple-600 dark:text-purple-400 mb-1">
              Fat (g)
            </label>
            <input
              type="number"
              step="any"
              min="0"
              value={fat}
              onChange={(e) => setFat(e.target.value)}
              placeholder="0"
              className="w-full px-2.5 py-2 text-sm text-center rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mb-1">
              Fiber (g)
            </label>
            <input
              type="number"
              step="any"
              min="0"
              value={fiber}
              onChange={(e) => setFiber(e.target.value)}
              placeholder="0"
              className="w-full px-2.5 py-2 text-sm text-center rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="pt-3">
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Add Entry</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
