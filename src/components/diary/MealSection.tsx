import React, { useState } from 'react';
import { DBMealLogItem } from '../../database/db';
import { MealType } from '../../types/nutrition';
import { ActiveUserId } from '../../types/goals';
import { useApp } from '../../context/AppContext';
import { aggregateNutrition } from '../../utils/nutritionMath';
import { Plus, Trash2, Copy, Clock, Flame, Pencil, UserPlus, Check, BookmarkPlus, Bookmark } from 'lucide-react';
import confetti from 'canvas-confetti';

interface MealSectionProps {
  mealType: MealType;
  title: string;
  items: DBMealLogItem[];
  onAddFood: () => void;
  onCopyMeal: () => void;
  onEditFood: (item: DBMealLogItem) => void;
  onOpenTemplates?: (mealType: MealType) => void;
}

export const MealSection: React.FC<MealSectionProps> = ({
  mealType,
  title,
  items,
  onAddFood,
  onCopyMeal,
  onEditFood,
  onOpenTemplates,
}) => {
  const { deleteFoodLog, copyMealToUser, saveMealTemplate, activeUser, activeDate, userProfile } = useApp();
  const mealTotals = aggregateNutrition(items);
  const [copiedFeedback, setCopiedFeedback] = useState<string>('');
  const [isSavingTemplate, setIsSavingTemplate] = useState<boolean>(false);
  const [templateNameInput, setTemplateNameInput] = useState<string>('');

  const otherUserId: ActiveUserId = activeUser === 'vaibhav' ? 'manav' : 'vaibhav';
  const otherUserName = activeUser === 'vaibhav' ? 'Manav' : 'Vaibhav';

  const handleQuickCopyMealToOtherUser = async () => {
    if (items.length === 0) return;
    const res = await copyMealToUser(items, otherUserId, activeDate, mealType);
    confetti({ particleCount: 60, spread: 50, origin: { y: 0.7 } });
    setCopiedFeedback(`Copied ${title} (${res.count} items • ${res.calories} kcal) to ${otherUserName}'s database! 🚀`);
    setTimeout(() => setCopiedFeedback(''), 4500);
  };

  const handleQuickCopyItemToOtherUser = async (item: DBMealLogItem) => {
    await copyMealToUser([item], otherUserId, activeDate, mealType);
    confetti({ particleCount: 40, spread: 45, origin: { y: 0.7 } });
    setCopiedFeedback(`Copied "${item.foodName}" to ${otherUserName}'s ${title}! ✨`);
    setTimeout(() => setCopiedFeedback(''), 4000);
  };

  const handleStartSaveAsTemplate = () => {
    const defaultName = `${userProfile.name.split(' ')[0]}'s ${title} Combo`;
    setTemplateNameInput(defaultName);
    setIsSavingTemplate(true);
  };

  const handleConfirmSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0 || !templateNameInput.trim()) return;

    const tpl = await saveMealTemplate({
      name: templateNameInput.trim(),
      description: items.map((i) => `${i.quantity} ${i.unit} ${i.foodName.split('(')[0].trim()}`).join(', '),
      defaultMealType: mealType,
      userId: 'shared',
      items: items.map((i) => ({
        foodId: i.foodId,
        foodName: i.foodName,
        dietType: i.dietType,
        quantity: i.quantity,
        unit: i.unit,
        grams: i.grams,
        oilLevel: i.oilLevel || 'Normal',
        nutrition: i.nutrition,
      })),
      totalNutrition: mealTotals,
      tags: ['Saved Meal', title],
    });

    setIsSavingTemplate(false);
    setTemplateNameInput('');
    confetti({ particleCount: 50, spread: 45, origin: { y: 0.7 } });
    setCopiedFeedback(`Saved "${tpl.name}" to your Meal Templates! ✨`);
    setTimeout(() => setCopiedFeedback(''), 4500);
  };

  const getDietDot = (dietType: string) => {
    if (dietType === 'VEG') return 'bg-emerald-500';
    if (dietType === 'EGG') return 'bg-amber-500';
    return 'bg-rose-500';
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden transition-all">
      {/* Meal Header */}
      <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-850/40">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-8 rounded-full bg-blue-600 dark:bg-blue-500" />
          <div>
            <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {items.length} {items.length === 1 ? 'item' : 'items'} logged
            </span>
          </div>
        </div>

        {/* Meal Macro Summary Badges */}
        <div className="flex items-center gap-2 sm:gap-3 text-xs font-bold">
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-100 dark:border-orange-900/40">
            <Flame className="w-3.5 h-3.5" />
            <span>{mealTotals.calories} kcal</span>
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/40">
            <span>{mealTotals.protein}g P</span>
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/40 hidden sm:block">
            <span>{mealTotals.carbs}g C</span>
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-100 dark:border-purple-900/40 hidden sm:block">
            <span>{mealTotals.fat}g F</span>
          </div>
        </div>
      </div>

      {/* Food Items List */}
      <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
        {items.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-xs text-slate-400 dark:text-slate-500">
              No food logged for {title.toLowerCase()} yet.
            </p>
            <div className="mt-2.5 flex items-center justify-center gap-2">
              <button
                onClick={onAddFood}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 text-blue-600 dark:text-blue-400 text-xs font-bold transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log {title}</span>
              </button>
              {onOpenTemplates && (
                <button
                  onClick={() => onOpenTemplates(mealType)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 text-xs font-bold transition-all"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Use Saved Template</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors group"
            >
              <div
                onClick={() => onEditFood(item)}
                className="flex items-start gap-2.5 min-w-0 cursor-pointer flex-1"
                title="Click to edit food"
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${getDietDot(item.dietType)}`}
                />
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {item.foodName}
                    </span>
                    {item.oilLevel && item.oilLevel !== 'Normal' && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                        Oil: {item.oilLevel}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {item.quantity} {item.unit}
                    </span>
                    <span>({item.grams}g)</span>
                    {item.loggedAt && (
                      <span className="flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="w-3 h-3" />
                        {item.loggedAt}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Nutrition numbers, Edit & Delete */}
              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100">
                    {item.nutrition.calories} <span className="text-[10px] font-normal text-slate-400">kcal</span>
                  </div>
                  <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                    {item.nutrition.protein}g P
                    <span className="text-slate-400 font-normal hidden sm:inline"> • {item.nutrition.carbs}g C • {item.nutrition.fat}g F</span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickCopyItemToOtherUser(item);
                    }}
                    title={`Copy "${item.foodName}" to ${otherUserName}'s database`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors opacity-80 group-hover:opacity-100"
                  >
                    <UserPlus className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditFood(item);
                    }}
                    title="Edit food"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors opacity-80 group-hover:opacity-100"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteFoodLog(item.id);
                    }}
                    title="Remove food"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors opacity-80 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Inline Save as Template Prompt */}
      {isSavingTemplate && (
        <form
          onSubmit={handleConfirmSaveTemplate}
          className="px-4 py-3 bg-indigo-50/70 dark:bg-indigo-950/40 border-t border-indigo-200 dark:border-indigo-900/50 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <BookmarkPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <input
              type="text"
              value={templateNameInput}
              onChange={(e) => setTemplateNameInput(e.target.value)}
              placeholder="Enter template name..."
              autoFocus
              className="flex-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsSavingTemplate(false)}
              className="px-2.5 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm"
            >
              Save Template
            </button>
          </div>
        </form>
      )}

      {/* Copied Notification Banner */}
      {copiedFeedback && (
        <div className="px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/80 border-t border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between animate-fadeIn">
          <span className="flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            {copiedFeedback}
          </span>
          <button
            onClick={() => setCopiedFeedback('')}
            className="text-[10px] text-emerald-600 dark:text-emerald-400 hover:underline font-extrabold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Meal Footer Actions */}
      <div className="p-3 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800/60 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={onAddFood}
            className="flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors py-1 px-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/40"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
            <span>+ Add Food</span>
          </button>

          {onOpenTemplates && (
            <button
              onClick={() => onOpenTemplates(mealType)}
              className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition-colors py-1 px-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Templates</span>
            </button>
          )}
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Save Current Meal as Template */}
            <button
              type="button"
              onClick={handleStartSaveAsTemplate}
              className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 py-1.5 px-2.5 rounded-xl border border-indigo-200/70 dark:border-indigo-800/60 transition-all"
              title="Save these items as a reusable 1-tap Meal Template"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Save as Template</span>
            </button>

            {/* Quick Copy to the Other User Space */}
            <button
              onClick={handleQuickCopyMealToOtherUser}
              className={`flex items-center gap-1.5 text-[11px] font-bold py-1.5 px-3 rounded-xl transition-all shadow-sm active:scale-95 ${
                otherUserId === 'manav'
                  ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/80 hover:bg-emerald-200 dark:hover:bg-emerald-900 border border-emerald-300/60 dark:border-emerald-800/60'
                  : 'text-blue-700 dark:text-blue-300 bg-blue-100/80 dark:bg-blue-950/80 hover:bg-blue-200 dark:hover:bg-blue-900 border border-blue-300/60 dark:border-blue-800/60'
              }`}
              title={`Directly copy all ${items.length} item(s) in ${title} into ${otherUserName}'s database`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Copy to {otherUserName}</span>
            </button>

            <button
              onClick={onCopyMeal}
              className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors py-1.5 px-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Copy to custom date or meal"
            >
              <Copy className="w-3 h-3" />
              <span>Copy...</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
