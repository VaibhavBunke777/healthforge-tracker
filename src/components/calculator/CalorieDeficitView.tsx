import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ActivityLevel } from '../../types/goals';
import {
  calculateAllDeficits,
  DeficitCalculatorInputs,
  DeficitPaceResult,
} from '../../utils/calorieDeficit';
import {
  Calculator,
  Flame,
  Scale,
  TrendingDown,
  Sparkles,
  Check,
  AlertTriangle,
  Info,
  ChevronRight,
  Footprints,
  Activity,
  ShieldCheck,
  Calendar,
  RotateCcw,
  Zap,
  Save,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { UserSwitcher } from '../layout/UserSwitcher';

export const CalorieDeficitView: React.FC = () => {
  const {
    userProfile,
    updateProfile,
    nutritionTargets,
    updateTargets,
    currentDayMetrics,
    updateDailyWeight,
    setActiveTab,
  } = useApp();

  // Form State initialized from User Profile & current day metrics
  const [age, setAge] = useState<number>(userProfile.age || 21);
  const [sex, setSex] = useState<'MALE' | 'FEMALE'>(userProfile.sex || 'MALE');
  const [heightCm, setHeightCm] = useState<number>(userProfile.heightCm || 175);
  const [weightKg, setWeightKg] = useState<number>(
    currentDayMetrics?.weightKg || userProfile.weightKg || 78.5
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    userProfile.activityLevel || 'MODERATE'
  );

  // Optional inputs & measurements
  const [targetWeightKg, setTargetWeightKg] = useState<string>(
    userProfile.targetWeightKg ? String(userProfile.targetWeightKg) : (userProfile.goalType === 'FAT_LOSS' && weightKg > 5 ? String(Math.round(weightKg - 5)) : '')
  );
  const [bodyFatPct, setBodyFatPct] = useState<string>(
    userProfile.bodyFatPct ? String(userProfile.bodyFatPct) : ''
  );
  const [enableBodyFat, setEnableBodyFat] = useState(!!userProfile.bodyFatPct);
  const [waistInches, setWaistInches] = useState<string>(
    currentDayMetrics?.waistInches ? String(currentDayMetrics.waistInches) : (userProfile.waistInches ? String(userProfile.waistInches) : '')
  );

  // Metabolic inputs saving state
  const [metabolicSaveSuccess, setMetabolicSaveSuccess] = useState('');
  const [isSavingMetabolic, setIsSavingMetabolic] = useState(false);

  // Active selected pace for deep dive ('0.4' | '0.5' | '0.6' | '0.8')
  const [selectedPaceKey, setSelectedPaceKey] = useState<'0.4' | '0.5' | '0.6' | '0.8'>('0.5');

  // Success toast when targets applied
  const [appliedSuccess, setAppliedSuccess] = useState('');

  // Sync state if userProfile changes
  const handleResetToProfile = () => {
    setAge(userProfile.age || 21);
    setSex(userProfile.sex || 'MALE');
    setHeightCm(userProfile.heightCm || 175);
    setWeightKg(currentDayMetrics?.weightKg || userProfile.weightKg || 78.5);
    setActivityLevel(userProfile.activityLevel || 'MODERATE');
    setTargetWeightKg(userProfile.targetWeightKg ? String(userProfile.targetWeightKg) : '');
    setBodyFatPct(userProfile.bodyFatPct ? String(userProfile.bodyFatPct) : '');
    setEnableBodyFat(!!userProfile.bodyFatPct);
    setWaistInches(
      currentDayMetrics?.waistInches
        ? String(currentDayMetrics.waistInches)
        : userProfile.waistInches
        ? String(userProfile.waistInches)
        : ''
    );
  };

  // Automatically update when user switches space (Vaibhav <-> Manav)
  useEffect(() => {
    handleResetToProfile();
  }, [
    userProfile.name,
    userProfile.weightKg,
    userProfile.heightCm,
    userProfile.age,
    userProfile.sex,
    userProfile.activityLevel,
    userProfile.targetWeightKg,
    userProfile.bodyFatPct,
    userProfile.waistInches,
  ]);

  // Check if any metabolic inputs or measurements have unsaved changes
  const hasUnsavedChanges = useMemo(() => {
    const savedWeight = currentDayMetrics?.weightKg || userProfile.weightKg || 78.5;
    const savedTarget = userProfile.targetWeightKg ? String(userProfile.targetWeightKg) : '';
    const savedBf = userProfile.bodyFatPct ? String(userProfile.bodyFatPct) : '';
    const savedWaist = currentDayMetrics?.waistInches
      ? String(currentDayMetrics.waistInches)
      : userProfile.waistInches
      ? String(userProfile.waistInches)
      : '';

    return (
      age !== (userProfile.age || 21) ||
      sex !== (userProfile.sex || 'MALE') ||
      heightCm !== (userProfile.heightCm || 175) ||
      Math.abs(weightKg - savedWeight) > 0.01 ||
      activityLevel !== (userProfile.activityLevel || 'MODERATE') ||
      targetWeightKg !== savedTarget ||
      (enableBodyFat ? bodyFatPct !== savedBf : savedBf !== '') ||
      waistInches !== savedWaist
    );
  }, [
    age,
    sex,
    heightCm,
    weightKg,
    activityLevel,
    targetWeightKg,
    bodyFatPct,
    enableBodyFat,
    waistInches,
    userProfile,
    currentDayMetrics,
  ]);

  // Save metabolic inputs and body measurements directly to user profile and metrics
  const handleSaveMetabolicInputs = async () => {
    setIsSavingMetabolic(true);
    try {
      const parsedTarget = parseFloat(targetWeightKg) || undefined;
      const parsedBf = enableBodyFat && parseFloat(bodyFatPct) ? parseFloat(bodyFatPct) : undefined;
      const parsedWaist = parseFloat(waistInches) || undefined;

      const updatedProfile = {
        ...userProfile,
        age,
        sex,
        heightCm,
        weightKg,
        activityLevel,
        targetWeightKg: parsedTarget,
        bodyFatPct: parsedBf,
        waistInches: parsedWaist,
      };

      await updateProfile(updatedProfile);
      await updateDailyWeight(weightKg, parsedWaist, currentDayMetrics?.steps);

      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
      setMetabolicSaveSuccess(
        `All metabolic inputs & body measurements saved to ${userProfile.name}'s profile and daily tracker!`
      );
      setTimeout(() => setMetabolicSaveSuccess(''), 5000);
    } catch (err) {
      console.error('Failed to save metabolic inputs:', err);
    } finally {
      setIsSavingMetabolic(false);
    }
  };

  // Convert height cm to feet & inches display
  const heightFeetInches = useMemo(() => {
    const totalInches = heightCm / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);
    return `${feet}'${inches}"`;
  }, [heightCm]);

  // Convert weight kg to lbs display
  const weightLbs = useMemo(() => {
    return (weightKg * 2.20462).toFixed(1);
  }, [weightKg]);

  // Dynamic calculations
  const parsedTargetWeight = parseFloat(targetWeightKg) || undefined;
  const parsedBodyFat = enableBodyFat && parseFloat(bodyFatPct) ? parseFloat(bodyFatPct) : undefined;

  const calculationInputs: DeficitCalculatorInputs = useMemo(() => {
    return {
      age: Math.max(12, age),
      sex,
      heightCm: Math.max(100, heightCm),
      weightKg: Math.max(30, weightKg),
      activityLevel,
      bodyFatPct: parsedBodyFat,
      targetWeightKg: parsedTargetWeight,
    };
  }, [age, sex, heightCm, weightKg, activityLevel, parsedBodyFat, parsedTargetWeight]);

  const summary = useMemo(() => {
    return calculateAllDeficits(calculationInputs);
  }, [calculationInputs]);

  // Selected pace result object
  const activePaceResult: DeficitPaceResult = useMemo(() => {
    switch (selectedPaceKey) {
      case '0.4':
        return summary.paces.p04;
      case '0.5':
        return summary.paces.p05;
      case '0.6':
        return summary.paces.p06;
      case '0.8':
        return summary.paces.p08;
      default:
        return summary.paces.p05;
    }
  }, [selectedPaceKey, summary]);

  // Apply selected deficit target to app goals
  const handleApplyTargets = async () => {
    const newTargets = {
      ...nutritionTargets,
      calories: activePaceResult.targetDailyCalories,
      protein: activePaceResult.recommendedMacros.protein,
      carbs: activePaceResult.recommendedMacros.carbs,
      fat: activePaceResult.recommendedMacros.fat,
      fiber: 30,
    };

    await updateTargets(newTargets);

    // Also update user profile with goalType FAT_LOSS
    await updateProfile({
      ...userProfile,
      age,
      sex,
      heightCm,
      weightKg,
      activityLevel,
      goalType: 'FAT_LOSS',
    });

    confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    setAppliedSuccess(
      `Daily target updated to ${activePaceResult.targetDailyCalories} kcal (${activePaceResult.recommendedMacros.protein}g protein)! Your Food Diary is now synced.`
    );
    setTimeout(() => setAppliedSuccess(''), 6000);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5" />
                Evidence-Based Energy Engine
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200/50 dark:border-emerald-800/40">
                1 kg fat ≈ 7,700 kcal
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight mt-1">
              Calorie Deficit & Fat Loss Planner
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Calculate the precise daily calorie deficit needed to lose{' '}
              <span className="font-bold text-slate-700 dark:text-slate-200">0.4, 0.5, 0.6, or 0.8 kg/week</span> based on your age, sex, height, weight, and activity level.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <UserSwitcher variant="compact" />

            <button
              type="button"
              onClick={handleResetToProfile}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all flex items-center gap-1.5"
              title="Reload inputs from saved user profile"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Sync Profile</span>
            </button>
          </div>
        </div>

        {/* Applied Success Toast */}
        {appliedSuccess && (
          <div className="mt-4 p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2 animate-fadeIn">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{appliedSuccess}</span>
            </div>
            <button
              onClick={() => setActiveTab('diary')}
              className="text-[11px] font-extrabold underline hover:text-emerald-900 dark:hover:text-emerald-100 shrink-0"
            >
              Go to Food Diary →
            </button>
          </div>
        )}
      </div>

      {/* Main Grid: Inputs Form (5 cols) & Metabolic Baseline (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Personal Inputs Form (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100">
                Metabolic Inputs & Measurements
              </h3>
            </div>
            {hasUnsavedChanges ? (
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 flex items-center gap-1 animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Unsaved Changes
              </span>
            ) : (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                Profile Synced ✓
              </span>
            )}
          </div>

          {/* Sex Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Biological Sex
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['MALE', 'FEMALE'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSex(s)}
                  className={`py-2 rounded-xl text-xs font-extrabold transition-all border ${
                    sex === s
                      ? 'bg-blue-600 border-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {s === 'MALE' ? 'Male' : 'Female'}
                </button>
              ))}
            </div>
          </div>

          {/* Age & Current Weight */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Age (years)
              </label>
              <input
                type="number"
                min="14"
                max="100"
                value={age}
                onChange={(e) => setAge(parseInt(e.target.value) || 0)}
                className="w-full px-3.5 py-2 text-sm font-bold rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Weight (kg)
                </label>
                <span className="text-[11px] text-slate-400 font-medium">{weightLbs} lbs</span>
              </div>
              <input
                type="number"
                step="0.5"
                min="30"
                max="300"
                value={weightKg}
                onChange={(e) => setWeightKg(parseFloat(e.target.value) || 0)}
                className="w-full px-3.5 py-2 text-sm font-bold rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Height */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Height (cm)
              </label>
              <span className="text-[11px] text-slate-400 font-medium">{heightFeetInches}</span>
            </div>
            <input
              type="number"
              min="100"
              max="250"
              value={heightCm}
              onChange={(e) => setHeightCm(parseInt(e.target.value) || 0)}
              className="w-full px-3.5 py-2 text-sm font-bold rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Activity Level */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Daily Physical Activity Level
            </label>
            <select
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="SEDENTARY">Sedentary (Desk job, little movement, 1.2x)</option>
              <option value="LIGHT">Lightly Active (1-3 workout days/wk, 1.375x)</option>
              <option value="MODERATE">Moderately Active (3-5 workout days/wk, 1.55x)</option>
              <option value="VERY_ACTIVE">Very Active (6-7 intense workout days/wk, 1.725x)</option>
              <option value="EXTRA_ACTIVE">Extra Active (Heavy labor or 2x/day training, 1.9x)</option>
            </select>
          </div>

          {/* Target Weight (Optional) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Goal / Target Weight (kg) <span className="font-normal text-slate-400">(optional)</span>
              </label>
              {parsedTargetWeight && parsedTargetWeight < weightKg && (
                <span className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                  -{(weightKg - parsedTargetWeight).toFixed(1)} kg to lose
                </span>
              )}
            </div>
            <input
              type="number"
              step="0.5"
              placeholder="e.g. 72.0"
              value={targetWeightKg}
              onChange={(e) => setTargetWeightKg(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-bold rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Waist Measurement (Optional) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Waist Circumference (inches) <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <span className="text-[11px] text-slate-400 font-medium">Recomp Marker</span>
            </div>
            <input
              type="number"
              step="0.25"
              min="20"
              max="60"
              placeholder="e.g. 32.0"
              value={waistInches}
              onChange={(e) => setWaistInches(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-bold rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100"
            />
          </div>

          {/* Optional Body Fat % Toggle */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setEnableBodyFat(!enableBodyFat)}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                <span>{enableBodyFat ? '− Hide Body Fat %' : '+ Advanced: Body Fat % (Katch-McArdle)'}</span>
              </button>
            </div>
            {enableBodyFat && (
              <div className="mt-2 animate-fadeIn">
                <input
                  type="number"
                  step="0.5"
                  min="5"
                  max="50"
                  placeholder="e.g. 18%"
                  value={bodyFatPct}
                  onChange={(e) => setBodyFatPct(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-bold rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Uses Lean Body Mass for superior BMR accuracy when known.
                </span>
              </div>
            )}
          </div>

          {/* Dedicated Save Metabolic Inputs & Measurements Action */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveMetabolicInputs}
                disabled={isSavingMetabolic}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all shadow-sm active:scale-98 disabled:opacity-50 ${
                  hasUnsavedChanges
                    ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/25 ring-2 ring-blue-500/30'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
                }`}
                title="Save updated measurements and metabolic inputs to user profile and today's metrics"
              >
                <Save className="w-4 h-4" />
                <span>
                  {isSavingMetabolic
                    ? 'Saving...'
                    : hasUnsavedChanges
                    ? 'Save Metabolic Inputs & Measurements'
                    : 'Inputs & Measurements Saved ✓'}
                </span>
              </button>

              {hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={handleResetToProfile}
                  className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold transition-all"
                  title="Revert to previously saved profile values"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {metabolicSaveSuccess && (
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 animate-fadeIn">
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{metabolicSaveSuccess}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Metabolic Energy Breakdown (7 cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" />
                Baseline Energy Expenditure
              </h3>
              <span className="text-xs font-bold text-slate-500">Mifflin-St Jeor</span>
            </div>

            {/* BMR vs TDEE vs BMI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
              {/* BMR */}
              <div className="p-4 rounded-2xl bg-orange-50/70 dark:bg-orange-950/30 border border-orange-200/50 dark:border-orange-900/40">
                <div className="text-xs font-bold text-orange-600 dark:text-orange-400 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" />
                  <span>BMR (Basal Rate)</span>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                  {summary.bmr} <span className="text-xs font-normal text-slate-500">kcal</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                  Calories burned at total rest just to maintain vital bodily organs.
                </p>
              </div>

              {/* TDEE */}
              <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/50 dark:border-blue-900/40">
                <div className="text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5" />
                  <span>TDEE (Maintenance)</span>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                  {summary.tdee} <span className="text-xs font-normal text-slate-500">kcal</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                  Daily calories to maintain your exact weight with current activity.
                </p>
              </div>

              {/* BMI */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-400 flex items-center gap-1">
                  <Scale className="w-3.5 h-3.5" />
                  <span>BMI Metric</span>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                  {summary.bmi}{' '}
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                    {summary.bmiCategory}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-tight">
                  Body Mass Index ratio based on {heightCm} cm height.
                </p>
              </div>
            </div>
          </div>

          {/* Energy Deficit Concept Infographic Box */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-transparent border border-blue-200/60 dark:border-blue-900/40 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-900 dark:text-blue-300">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>How the Fat Loss Math Works</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              To lose adipose body fat, your body must burn more energy than you consume. Because 1 kg of body fat equates to approximately{' '}
              <span className="font-bold text-slate-800 dark:text-slate-100">7,700 kcal</span>, dividing your target weekly loss by 7 days gives your required daily deficit below maintenance ({summary.tdee} kcal).
            </p>
          </div>
        </div>
      </div>

      {/* Comparison Grid: The 5 Fat Loss Paces */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-black text-lg text-slate-900 dark:text-slate-100 tracking-tight">
              Compare All Fat Loss Deficits
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select a pace card below to inspect recommended macros, daily strategy, and projected timeline.
            </p>
          </div>
        </div>

        {/* 4 Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Card 1: 0.4 kg/week */}
          {(() => {
            const p = summary.paces.p04;
            const isSelected = selectedPaceKey === '0.4';
            return (
              <div
                onClick={() => setSelectedPaceKey('0.4')}
                className={`p-4 rounded-2xl cursor-pointer transition-all border-2 flex flex-col justify-between relative ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30 shadow-md ring-2 ring-emerald-500/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      Gentle
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">0.4 kg/wk</span>
                  </div>
                  <div className="text-xl font-black text-slate-900 dark:text-slate-100">
                    -{p.dailyDeficit} <span className="text-xs font-normal text-slate-500">kcal/day</span>
                  </div>
                  <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {p.targetDailyCalories} kcal intake
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                    Easiest adherence, minimal hunger, maximum strength retention.
                  </p>
                </div>

                <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">{p.lossPctPerWeek}% BW/wk</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">Select →</span>
                </div>
              </div>
            );
          })()}

          {/* Card 2: 0.5 kg/week */}
          {(() => {
            const p = summary.paces.p05;
            const isSelected = selectedPaceKey === '0.5';
            return (
              <div
                onClick={() => setSelectedPaceKey('0.5')}
                className={`p-4 rounded-2xl cursor-pointer transition-all border-2 flex flex-col justify-between relative ${
                  isSelected
                    ? 'border-cyan-500 bg-cyan-50/40 dark:bg-cyan-950/30 shadow-md ring-2 ring-cyan-500/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-cyan-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-cyan-100 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300">
                      Classic
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">0.5 kg/wk</span>
                  </div>
                  <div className="text-xl font-black text-slate-900 dark:text-slate-100">
                    -{p.dailyDeficit} <span className="text-xs font-normal text-slate-500">kcal/day</span>
                  </div>
                  <div className="text-xs font-extrabold text-cyan-600 dark:text-cyan-400 mt-0.5">
                    {p.targetDailyCalories} kcal intake
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                    Proven standard pace: steady fat loss while protecting muscle and training drive.
                  </p>
                </div>

                <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">{p.lossPctPerWeek}% BW/wk</span>
                  <span className="font-bold text-cyan-600 dark:text-cyan-400">Select →</span>
                </div>
              </div>
            );
          })()}

          {/* Card 3: 0.6 kg/week (Recommended Sweet Spot) */}
          {(() => {
            const p = summary.paces.p06;
            const isSelected = selectedPaceKey === '0.6';
            return (
              <div
                onClick={() => setSelectedPaceKey('0.6')}
                className={`p-4 rounded-2xl cursor-pointer transition-all border-2 flex flex-col justify-between relative ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/40 shadow-lg ring-2 ring-blue-500/20'
                    : 'border-blue-200 dark:border-blue-900/60 bg-white dark:bg-slate-900 hover:border-blue-400'
                }`}
              >
                <div className="absolute -top-2.5 right-3 px-2 py-0.5 bg-blue-600 text-white text-[9px] font-black uppercase rounded-full tracking-wider shadow-sm">
                  Recommended
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">
                      Optimal
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">0.6 kg/wk</span>
                  </div>
                  <div className="text-xl font-black text-slate-900 dark:text-slate-100">
                    -{p.dailyDeficit} <span className="text-xs font-normal text-slate-500">kcal/day</span>
                  </div>
                  <div className="text-xs font-extrabold text-blue-600 dark:text-blue-400 mt-0.5">
                    {p.targetDailyCalories} kcal intake
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                    Ideal balance of quick fat loss and gym workout intensity.
                  </p>
                </div>

                <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">{p.lossPctPerWeek}% BW/wk</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">Select →</span>
                </div>
              </div>
            );
          })()}

          {/* Card 4: 0.8 kg/week */}
          {(() => {
            const p = summary.paces.p08;
            const isSelected = selectedPaceKey === '0.8';
            return (
              <div
                onClick={() => setSelectedPaceKey('0.8')}
                className={`p-4 rounded-2xl cursor-pointer transition-all border-2 flex flex-col justify-between relative ${
                  isSelected
                    ? 'border-amber-500 bg-amber-50/40 dark:bg-amber-950/30 shadow-md ring-2 ring-amber-500/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                      Moderate
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">0.8 kg/wk</span>
                  </div>
                  <div className="text-xl font-black text-slate-900 dark:text-slate-100">
                    -{p.dailyDeficit} <span className="text-xs font-normal text-slate-500">kcal/day</span>
                  </div>
                  <div className="text-xs font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
                    {p.targetDailyCalories} kcal intake
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                    Faster results; requires high protein and disciplined meal tracking.
                  </p>
                </div>

                <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">{p.lossPctPerWeek}% BW/wk</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">Select →</span>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Selected Pace Deep Dive Container */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border border-slate-200/80 dark:border-slate-800 shadow-md space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Action Plan & Macros
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  activePaceResult.feasibility === 'RECOMMENDED'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                }`}
              >
                {activePaceResult.feasibilityLabel}
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight mt-1">
              Target: {activePaceResult.label} ({activePaceResult.tagline})
            </h3>
          </div>

          <button
            type="button"
            onClick={handleApplyTargets}
            className="px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-blue-500/25 transition-all flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Apply as My Daily Targets</span>
          </button>
        </div>

        {/* Metabolic Warnings if below BMR or medical floor */}
        {(activePaceResult.isBelowBMR || activePaceResult.isBelowSafeFloor) && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Metabolic Notice: Target Calories Dip Below BMR ({summary.bmr} kcal)</span>
            </div>
            <p className="text-xs text-amber-800/90 dark:text-amber-300/90 leading-relaxed pl-6">
              Consuming fewer calories than your resting Basal Metabolic Rate for an extended period can lead to lethargy, reduced thyroid output, and muscle loss.
              <span className="font-bold"> Better approach:</span> Create part of this deficit by increasing physical steps and cardio instead of cutting all calories from meals.
            </p>
          </div>
        )}

        {/* Macro Targets Grid */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Prescribed Daily Macronutrient Distribution
            </h4>
            <span className="text-xs text-slate-400">High-Protein Muscle-Preserving Ratio</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Daily Calories */}
            <div className="p-4 rounded-2xl bg-orange-50/80 dark:bg-orange-950/30 border border-orange-200/60 dark:border-orange-900/40">
              <div className="text-xs font-bold text-orange-600 dark:text-orange-400 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" />
                <span>Daily Calories</span>
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {activePaceResult.targetDailyCalories}
                <span className="text-xs font-normal text-slate-500 ml-1">kcal</span>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                -{activePaceResult.dailyDeficit} kcal from {summary.tdee}
              </span>
            </div>

            {/* Protein */}
            <div className="p-4 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/60 dark:border-blue-900/40">
              <div className="text-xs font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                <span>Protein (High)</span>
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {activePaceResult.recommendedMacros.protein}g
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                ~2.0g per kg body weight
              </span>
            </div>

            {/* Carbs */}
            <div className="p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40">
              <div className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <span>Carbohydrates</span>
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {activePaceResult.recommendedMacros.carbs}g
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                Energy for training & brain
              </span>
            </div>

            {/* Fat */}
            <div className="p-4 rounded-2xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200/60 dark:border-purple-900/40">
              <div className="text-xs font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1">
                <span>Healthy Fat</span>
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {activePaceResult.recommendedMacros.fat}g
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                Hormonal balance baseline
              </span>
            </div>
          </div>
        </div>

        {/* Deficit Composition Strategy: Diet vs Daily Activity */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Footprints className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Recommended Deficit Split: Diet vs Activity
            </h4>
            <span className="text-[11px] font-semibold text-slate-400">Avoid 100% Hunger Strain</span>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Rather than cutting your entire {activePaceResult.dailyDeficit} kcal deficit solely from food, the most sustainable strategy combines nutritional moderation with non-exercise activity (NEAT):
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                1. Dietary Reduction: <span className="text-blue-600 dark:text-blue-400">~{activePaceResult.strategy.foodReductionKcal} kcal/day</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Slightly smaller portions of rice/roti, zero liquid sugar, low oil hostel options.
              </p>
            </div>

            <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                2. Activity Expenditure: <span className="text-emerald-600 dark:text-emerald-400">~{activePaceResult.strategy.activityExpenditureKcal} kcal/day</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Aim for an extra <span className="font-bold text-slate-700 dark:text-slate-300">+{activePaceResult.strategy.suggestedExtraSteps.toLocaleString()} daily steps</span> or a 25-minute brisk walk.
              </p>
            </div>
          </div>
        </div>

        {/* Projected Timeline Card if Target Weight provided */}
        {activePaceResult.timeline ? (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent border border-emerald-200 dark:border-emerald-900/40 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-black">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                  Projected Goal Arrival: {activePaceResult.timeline.projectedDateStr}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  At this rate, losing {((weightKg - (parsedTargetWeight || 0))).toFixed(1)} kg takes approximately{' '}
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{activePaceResult.timeline.weeksNeeded} weeks</span> of consistent adherence.
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {activePaceResult.timeline.weeksNeeded}
              </span>
              <span className="text-xs font-bold text-slate-500 ml-1">weeks</span>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span>💡 Enter an optional Target Weight in the inputs above to see your exact estimated completion date.</span>
          </div>
        )}
      </div>

      {/* Educational Guide: Evidence-Based Fat Loss Rules */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <h3 className="font-extrabold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          Clinical Principles for Long-Term Body Recomposition
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1.5">
            <h5 className="font-bold text-slate-800 dark:text-slate-200">1. Rate of Loss Limit (1% Rule)</h5>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              Losing more than 1.0% of your total body weight per week accelerates muscle loss, decreases resting metabolic rate, and triggers ravenous ghrelin surges.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1.5">
            <h5 className="font-bold text-slate-800 dark:text-slate-200">2. High Protein Spares Muscle</h5>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              Consuming 2.0g to 2.2g of protein per kg preserves lean contractile tissue during calorie deficits. Prioritize boiled eggs, whey protein, paneer, and dals.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1.5">
            <h5 className="font-bold text-slate-800 dark:text-slate-200">3. Resistance Training is Mandatory</h5>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
              A calorie deficit signals the body to dump mass. Progressive resistance training tells the body that muscle is vital, forcing it to burn stored adipose fat instead.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
