import React, { useState } from 'react';
import { Modal } from '../layout/Modal';
import { DBMealLogItem } from '../../database/db';
import { useApp } from '../../context/AppContext';
import { getTodayDateString, getAdjacentDate, formatDisplayDate } from '../../utils/dateUtils';
import { MealType } from '../../types/nutrition';
import { ActiveUserId, USERS } from '../../types/goals';
import { aggregateNutrition } from '../../utils/nutritionMath';
import { Copy, Calendar, User, ArrowRight, Check, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

interface DayCopyModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemsToCopy: DBMealLogItem[];
  sourceTitle: string;
  sourceMealType?: MealType;
  initialTargetUser?: ActiveUserId;
  onSuccessMessage?: (msg: string) => void;
}

export const DayCopyModal: React.FC<DayCopyModalProps> = ({
  isOpen,
  onClose,
  itemsToCopy,
  sourceTitle,
  sourceMealType,
  initialTargetUser,
  onSuccessMessage,
}) => {
  const { copyMealToUser, activeUser, activeDate } = useApp();

  const otherUser: ActiveUserId = activeUser === 'vaibhav' ? 'manav' : 'vaibhav';
  const [targetUser, setTargetUser] = useState<ActiveUserId>(
    initialTargetUser || otherUser
  );
  const [targetDate, setTargetDate] = useState<string>(activeDate || getTodayDateString());
  const [targetMeal, setTargetMeal] = useState<MealType>(sourceMealType || 'LUNCH');
  const [isCopying, setIsCopying] = useState(false);

  const totals = aggregateNutrition(itemsToCopy);
  const targetUserMeta = USERS.find((u) => u.id === targetUser) || USERS[0];
  const isDifferentUser = targetUser !== activeUser;

  const handleCopy = async () => {
    if (itemsToCopy.length === 0 || isCopying) return;
    setIsCopying(true);
    try {
      await copyMealToUser(
        itemsToCopy,
        targetUser,
        targetDate,
        sourceMealType ? targetMeal : undefined
      );

      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });

      if (onSuccessMessage) {
        onSuccessMessage(
          `Copied ${itemsToCopy.length} item(s) to ${targetUserMeta.name}'s ${sourceMealType ? targetMeal.toLowerCase() : 'day'} log!`
        );
      }
      onClose();
    } catch (err) {
      console.error('Failed to copy meal:', err);
    } finally {
      setIsCopying(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Copy ${sourceTitle}`}
      subtitle={`Duplicate ${itemsToCopy.length} item(s) across dates or between user spaces`}
      maxWidth="md"
    >
      <div className="space-y-4 pt-1">
        {/* Destination User Picker */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-500" />
              Destination User Space
            </span>
            {isDifferentUser && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                Cross-User Transfer
              </span>
            )}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {USERS.map((user) => {
              const isSelected = targetUser === user.id;
              const isCurrentActive = activeUser === user.id;
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => setTargetUser(user.id)}
                  className={`p-3 rounded-2xl border-2 text-left transition-all flex items-center justify-between ${
                    isSelected
                      ? user.id === 'vaibhav'
                        ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/50 shadow-sm ring-2 ring-blue-500/20'
                        : 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/50 shadow-sm ring-2 ring-emerald-500/20'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-white dark:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black text-white ${
                        user.id === 'vaibhav' ? 'bg-blue-600' : 'bg-emerald-600'
                      }`}
                    >
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-900 dark:text-slate-100">
                        {user.name}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {isCurrentActive ? '(Current Space)' : '(Other User)'}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <div
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-white text-[10px] ${
                        user.id === 'vaibhav' ? 'bg-blue-600' : 'bg-emerald-600'
                      }`}
                    >
                      <Check className="w-2.5 h-2.5" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Destination Date */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-500" />
              Destination Date
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setTargetDate(activeDate)}
                className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 hover:bg-blue-50"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setTargetDate(getAdjacentDate(activeDate, 1))}
                className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              >
                Tomorrow
              </button>
            </div>
          </label>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            Target date: <span className="font-semibold text-slate-700 dark:text-slate-300">{formatDisplayDate(targetDate)}</span>
          </p>
        </div>

        {/* Destination Meal (if single meal) */}
        {sourceMealType && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Destination Meal:
            </label>
            <select
              value={targetMeal}
              onChange={(e) => setTargetMeal(e.target.value as MealType)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              <option value="BREAKFAST">Breakfast</option>
              <option value="LUNCH">Lunch</option>
              <option value="TIFFIN">Tiffin</option>
              <option value="DINNER">Dinner</option>
            </select>
          </div>
        )}

        {/* Items & Nutrition Summary Banner */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-300">
              Payload to Transfer:
            </span>
            <span className="font-extrabold text-blue-600 dark:text-blue-400">
              {itemsToCopy.length} item{itemsToCopy.length > 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span className="px-2 py-0.5 rounded bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300">
              {totals.calories} kcal
            </span>
            <span className="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
              {totals.protein}g protein
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
              {totals.carbs}g carbs
            </span>
            <span className="px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
              {totals.fat}g fat
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 pt-0.5">
            Includes: {itemsToCopy.map((i) => i.foodName).join(', ')}
          </p>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleCopy}
            disabled={itemsToCopy.length === 0 || isCopying}
            className={`w-full py-3 rounded-2xl font-black text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-98 disabled:opacity-50 text-white ${
              targetUser === 'vaibhav'
                ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/25'
                : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/25'
            }`}
          >
            <Copy className="w-4 h-4" />
            <span>
              {isCopying
                ? 'Copying...'
                : `Copy to ${targetUserMeta.name}'s Database`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </Modal>
  );
};
