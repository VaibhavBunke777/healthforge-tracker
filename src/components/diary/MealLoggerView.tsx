import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { MealSection } from './MealSection';
import { AddFoodModal } from './AddFoodModal';
import { EditFoodModal } from './EditFoodModal';
import { DayCopyModal } from './DayCopyModal';
import { QuickAddCustomModal } from './QuickAddCustomModal';
import { MealTemplatesModal } from './MealTemplatesModal';
import { MealType, MealTemplate } from '../../types/nutrition';
import { aggregateNutrition } from '../../utils/nutritionMath';
import { formatDisplayDate } from '../../utils/dateUtils';
import {
  Flame,
  Plus,
  Copy,
  Droplets,
  Sparkles,
  ChevronRight,
  Save,
  Check,
  UserPlus,
  Bookmark,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { db, DBMealLogItem } from '../../database/db';
import { ActiveUserId } from '../../types/goals';
import { UserSwitcher } from '../layout/UserSwitcher';

export const MealLoggerView: React.FC = () => {
  const {
    activeDate,
    currentDayMealLogs,
    currentDayMetrics,
    updateDailyWater,
    nutritionTargets,
    userProfile,
    activeUser,
    copyMealToUser,
    mealTemplates,
    logMealTemplate,
    addFoodModalMeal,
    openAddFoodModal,
    closeAddFoodModal,
    setActiveTab,
  } = useApp();

  const otherUserId: ActiveUserId = activeUser === 'vaibhav' ? 'manav' : 'vaibhav';
  const otherUserName = activeUser === 'vaibhav' ? 'Manav' : 'Vaibhav';

  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [copyItems, setCopyItems] = useState<any[]>([]);
  const [copyTitle, setCopyTitle] = useState('');
  const [copyMealType, setCopyMealType] = useState<MealType | undefined>(undefined);

  const [quickCustomOpen, setQuickCustomOpen] = useState(false);
  const [quickCustomMeal, setQuickCustomMeal] = useState<MealType>('LUNCH');

  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [templatesModalMeal, setTemplatesModalMeal] = useState<MealType>('LUNCH');

  const [editingFoodItem, setEditingFoodItem] = useState<DBMealLogItem | null>(null);

  const [saveSuccessMessage, setSaveSuccessMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveFoodLog = async () => {
    setIsSaving(true);
    try {
      if (currentDayMealLogs.length > 0) {
        await db.mealLogs.bulkPut(currentDayMealLogs);
      }
      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setSaveSuccessMessage(`All diary changes saved permanently to your local database! (${nowStr})`);
      setTimeout(() => setSaveSuccessMessage(''), 4500);
    } catch (err) {
      console.error('Error saving food log:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickLogTemplate = async (tpl: MealTemplate) => {
    const res = await logMealTemplate(tpl, tpl.defaultMealType, 1);
    confetti({ particleCount: 65, spread: 55, origin: { y: 0.65 } });
    setSaveSuccessMessage(
      `Logged "${tpl.name}" (${res.count} items • ${res.calories} kcal • ${res.protein}g P) to ${tpl.defaultMealType.charAt(0) + tpl.defaultMealType.slice(1).toLowerCase()}! 🚀`
    );
    setTimeout(() => setSaveSuccessMessage(''), 4500);
  };

  // Segregate meals
  const breakfastItems = useMemo(
    () => currentDayMealLogs.filter((m) => m.mealType === 'BREAKFAST'),
    [currentDayMealLogs]
  );
  const lunchItems = useMemo(
    () => currentDayMealLogs.filter((m) => m.mealType === 'LUNCH'),
    [currentDayMealLogs]
  );
  const tiffinItems = useMemo(
    () => currentDayMealLogs.filter((m) => m.mealType === 'TIFFIN'),
    [currentDayMealLogs]
  );
  const dinnerItems = useMemo(
    () => currentDayMealLogs.filter((m) => m.mealType === 'DINNER'),
    [currentDayMealLogs]
  );

  const dayTotals = aggregateNutrition(currentDayMealLogs);

  const calRemaining = nutritionTargets.calories - dayTotals.calories;
  const proteinRemaining = Number((nutritionTargets.protein - dayTotals.protein).toFixed(1));

  const handleCopyMeal = (type: MealType, title: string, items: any[]) => {
    setCopyItems(items);
    setCopyTitle(title);
    setCopyMealType(type);
    setCopyModalOpen(true);
  };

  const handleCopyEntireDay = () => {
    setCopyItems(currentDayMealLogs);
    setCopyTitle(`Entire Day (${formatDisplayDate(activeDate)})`);
    setCopyMealType(undefined);
    setCopyModalOpen(true);
  };

  const handleCopyEntireDayToOtherUser = async () => {
    if (currentDayMealLogs.length === 0) return;
    const res = await copyMealToUser(currentDayMealLogs, otherUserId, activeDate);
    confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
    setSaveSuccessMessage(`Successfully copied entire day (${res.count} items • ${res.calories} kcal) to ${otherUserName}'s database! 🚀`);
    setTimeout(() => setSaveSuccessMessage(''), 5000);
  };

  const handleAddWater = (ml: number) => {
    const current = currentDayMetrics?.waterMl || 0;
    updateDailyWater(current + ml);
  };

  const openTemplatesForMeal = (mealType: MealType) => {
    setTemplatesModalMeal(mealType);
    setTemplatesModalOpen(true);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Banner: Daily Macro Tracker Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                {userProfile.name}'s Food Diary
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="text-xs font-semibold text-slate-500">
                {formatDisplayDate(activeDate)}
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200/50 dark:border-emerald-800/40">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Distinct Log
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
              Daily Nutrition Summary
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <UserSwitcher variant="compact" />

            <button
              onClick={() => openTemplatesForMeal('LUNCH')}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-1.5"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Meal Templates ({mealTemplates.length})</span>
            </button>

            <button
              onClick={handleSaveFoodLog}
              disabled={isSaving}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Food Log'}</span>
            </button>

            <button
              onClick={() => {
                setQuickCustomMeal('LUNCH');
                setQuickCustomOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Quick Macro Entry</span>
            </button>

            {currentDayMealLogs.length > 0 && (
              <>
                <button
                  onClick={handleCopyEntireDayToOtherUser}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5 shadow-sm active:scale-95 ${
                    otherUserId === 'manav'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 border border-emerald-300/50'
                      : 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 hover:bg-blue-200 border border-blue-300/50'
                  }`}
                  title={`Directly copy all ${currentDayMealLogs.length} logged item(s) to ${otherUserName}'s database`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Copy Day to {otherUserName}</span>
                </button>

                <button
                  onClick={handleCopyEntireDay}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all flex items-center gap-1.5"
                  title="Copy to custom date or user"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Day...</span>
                </button>
              </>
            )}
          </div>
        </div>

        {saveSuccessMessage && (
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2 animate-fadeIn">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>{saveSuccessMessage}</span>
            </div>
            <span className="text-[10px] text-emerald-600/80 font-normal">Survives tab close</span>
          </div>
        )}

        {/* Macro Progress Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
          {/* Calories */}
          <div className="col-span-2 sm:col-span-1 p-3.5 rounded-2xl bg-orange-50/80 dark:bg-orange-950/30 border border-orange-200/50 dark:border-orange-900/40">
            <div className="flex items-center justify-between text-xs font-bold text-orange-600 dark:text-orange-400">
              <span className="flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" />
                Calories
              </span>
              <span>{Math.round((dayTotals.calories / (nutritionTargets.calories || 1)) * 100)}%</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
              {dayTotals.calories}{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                / {nutritionTargets.calories}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {calRemaining >= 0 ? `${calRemaining} kcal left` : `${Math.abs(calRemaining)} kcal over`}
            </div>
          </div>

          {/* Protein */}
          <div className="p-3.5 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-900/40">
            <div className="flex items-center justify-between text-xs font-bold text-blue-600 dark:text-blue-400">
              <span>Protein</span>
              <span>{Math.round((dayTotals.protein / (nutritionTargets.protein || 1)) * 100)}%</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
              {dayTotals.protein}g{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                / {nutritionTargets.protein}g
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {proteinRemaining > 0 ? `${proteinRemaining}g remaining` : 'Target achieved! 🎉'}
            </div>
          </div>

          {/* Carbs */}
          <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/50 dark:border-amber-900/40">
            <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
              <span>Carbs</span>
              <span>{Math.round((dayTotals.carbs / (nutritionTargets.carbs || 1)) * 100)}%</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
              {dayTotals.carbs}g{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                / {nutritionTargets.carbs}g
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {nutritionTargets.carbs - dayTotals.carbs}g remaining
            </div>
          </div>

          {/* Fat */}
          <div className="p-3.5 rounded-2xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200/50 dark:border-purple-900/40">
            <div className="flex items-center justify-between text-xs font-bold text-purple-600 dark:text-purple-400">
              <span>Fat</span>
              <span>{Math.round((dayTotals.fat / (nutritionTargets.fat || 1)) * 100)}%</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
              {dayTotals.fat}g{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                / {nutritionTargets.fat}g
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {nutritionTargets.fat - dayTotals.fat}g remaining
            </div>
          </div>

          {/* Fiber */}
          <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-900/40">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <span>Fiber</span>
              <span>{Math.round((dayTotals.fiber / (nutritionTargets.fiber || 30)) * 100)}%</span>
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
              {dayTotals.fiber}g{' '}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                / {nutritionTargets.fiber || 30}g
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Gut health & digestion
            </div>
          </div>
        </div>

        {/* 1-Tap Saved Meal Templates Bar */}
        {mealTemplates.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-indigo-500" />
                <span>1-Tap Saved Meal Templates</span>
              </span>
              <button
                type="button"
                onClick={() => openTemplatesForMeal('LUNCH')}
                className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
              >
                Manage / Create →
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {mealTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleQuickLogTemplate(tpl)}
                  className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200/60 dark:border-indigo-800/50 text-xs font-bold text-slate-800 dark:text-slate-200 shrink-0 transition-all active:scale-95"
                  title={`Click to log all ${tpl.items.length} items to ${tpl.defaultMealType}`}
                >
                  <Plus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 stroke-[3]" />
                  <span>{tpl.name}</span>
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-lg bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400">
                    {tpl.totalNutrition.calories} cal • {tpl.totalNutrition.protein}g P
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Link to Suggestions if protein remains */}
        {proteinRemaining > 15 && (
          <div className="p-3 rounded-2xl bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-transparent border border-blue-200/50 dark:border-blue-900/40 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <p className="text-xs text-slate-700 dark:text-slate-300">
                You still need <span className="font-bold text-blue-600 dark:text-blue-400">{proteinRemaining}g protein</span> today. Try the Smart Plate Combo Solver!
              </p>
            </div>
            <button
              onClick={() => setActiveTab('suggestions')}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 shrink-0"
            >
              <span>Smart Combos</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 4 Main Meal Sections */}
      <div className="space-y-4">
        <MealSection
          mealType="BREAKFAST"
          title="Breakfast"
          items={breakfastItems}
          onAddFood={() => openAddFoodModal('BREAKFAST')}
          onCopyMeal={() => handleCopyMeal('BREAKFAST', 'Breakfast', breakfastItems)}
          onEditFood={(item) => setEditingFoodItem(item)}
          onOpenTemplates={openTemplatesForMeal}
        />

        <MealSection
          mealType="LUNCH"
          title="Lunch"
          items={lunchItems}
          onAddFood={() => openAddFoodModal('LUNCH')}
          onCopyMeal={() => handleCopyMeal('LUNCH', 'Lunch', lunchItems)}
          onEditFood={(item) => setEditingFoodItem(item)}
          onOpenTemplates={openTemplatesForMeal}
        />

        <MealSection
          mealType="TIFFIN"
          title="Tiffin / Evening Snack"
          items={tiffinItems}
          onAddFood={() => openAddFoodModal('TIFFIN')}
          onCopyMeal={() => handleCopyMeal('TIFFIN', 'Tiffin', tiffinItems)}
          onEditFood={(item) => setEditingFoodItem(item)}
          onOpenTemplates={openTemplatesForMeal}
        />

        <MealSection
          mealType="DINNER"
          title="Dinner"
          items={dinnerItems}
          onAddFood={() => openAddFoodModal('DINNER')}
          onCopyMeal={() => handleCopyMeal('DINNER', 'Dinner', dinnerItems)}
          onEditFood={(item) => setEditingFoodItem(item)}
          onOpenTemplates={openTemplatesForMeal}
        />
      </div>

      {/* Water Tracking Row */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-cyan-50 dark:bg-cyan-950/50 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
            <Droplets className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
              Hydration Tracker
            </h4>
            <span className="text-xs text-slate-500">
              {((currentDayMetrics?.waterMl || 0) / 1000).toFixed(2)} / {((nutritionTargets.waterMl || 3000) / 1000).toFixed(1)} Liters
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleAddWater(250)}
            className="px-3 py-1.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 text-xs font-bold transition-all border border-cyan-200 dark:border-cyan-800"
          >
            +250 ml
          </button>
          <button
            onClick={() => handleAddWater(500)}
            className="px-3 py-1.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 text-xs font-bold transition-all border border-cyan-200 dark:border-cyan-800"
          >
            +500 ml
          </button>
          <button
            onClick={() => handleAddWater(1000)}
            className="px-3 py-1.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-900/60 text-xs font-bold transition-all border border-cyan-200 dark:border-cyan-800"
          >
            +1.0 L
          </button>
        </div>
      </div>

      {/* Add Food Modal */}
      {addFoodModalMeal && (
        <AddFoodModal
          isOpen={!!addFoodModalMeal}
          onClose={closeAddFoodModal}
          mealType={addFoodModalMeal}
        />
      )}

      {/* Edit Food Modal */}
      {editingFoodItem && (
        <EditFoodModal
          isOpen={!!editingFoodItem}
          onClose={() => setEditingFoodItem(null)}
          item={editingFoodItem}
        />
      )}

      {/* Day Copy Modal */}
      {copyModalOpen && (
        <DayCopyModal
          isOpen={copyModalOpen}
          onClose={() => setCopyModalOpen(false)}
          itemsToCopy={copyItems}
          sourceTitle={copyTitle}
          sourceMealType={copyMealType}
          onSuccessMessage={(msg) => {
            setSaveSuccessMessage(msg);
            setTimeout(() => setSaveSuccessMessage(''), 5000);
          }}
        />
      )}

      {/* Quick Custom Modal */}
      {quickCustomOpen && (
        <QuickAddCustomModal
          isOpen={quickCustomOpen}
          onClose={() => setQuickCustomOpen(false)}
          defaultMeal={quickCustomMeal}
        />
      )}

      {/* Saved Meal Templates Modal */}
      {templatesModalOpen && (
        <MealTemplatesModal
          isOpen={templatesModalOpen}
          onClose={() => setTemplatesModalOpen(false)}
          defaultMealType={templatesModalMeal}
          onTemplateLogged={(msg) => {
            setSaveSuccessMessage(msg);
            setTimeout(() => setSaveSuccessMessage(''), 5000);
          }}
        />
      )}
    </div>
  );
};
