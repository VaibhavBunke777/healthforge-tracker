import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { UserProfile, NutritionTargets, ServingCalibration, GoalType, ActivityLevel } from '../../types/goals';
import { exportUserDataAsJSON, importUserDataFromJSON, resetPersonalLogsOnly, seedDemoData } from '../../utils/exportImport';
import { UserSwitcher } from '../layout/UserSwitcher';
import {
  Settings,
  User,
  Target,
  Sliders,
  Download,
  Upload,
  RotateCcw,
  AlertTriangle,
  Sparkles,
  Check,
  Wifi,
  WifiOff,
  RefreshCw,
  Laptop,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const {
    userProfile,
    updateProfile,
    nutritionTargets,
    updateTargets,
    settings,
    updateSettings,
    refreshData,
    activeUser,
    syncStatus,
    triggerSync,
    setSyncServerUrl,
  } = useApp();

  // Profile Form
  const [profileForm, setProfileForm] = useState<UserProfile>(userProfile);
  // Targets Form
  const [targetsForm, setTargetsForm] = useState<NutritionTargets>(nutritionTargets);
  // Calibration Form
  const [calibrationForm, setCalibrationForm] = useState<ServingCalibration>(settings.servingCalibration);

  // Sync Form
  const [serverUrlInput, setServerUrlInput] = useState(syncStatus.serverUrl);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  // Sync forms whenever activeUser or userProfile changes
  useEffect(() => {
    setProfileForm(userProfile);
    setTargetsForm(nutritionTargets);
  }, [userProfile, nutritionTargets, activeUser]);

  useEffect(() => {
    setServerUrlInput(syncStatus.serverUrl);
  }, [syncStatus.serverUrl]);

  const [savedSuccess, setSavedSuccess] = useState('');
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [demoLoadedSuccess, setDemoLoadedSuccess] = useState(false);

  // Auto-calculate suggested targets based on formulas
  const calculateSuggestedTargets = () => {
    const weight = profileForm.weightKg || 78;
    const height = profileForm.heightCm || 175;
    const age = profileForm.age || 21;
    const sex = profileForm.sex;

    // Mifflin-St Jeor BMR
    let bmr = 10 * weight + 6.25 * height - 5 * age + (sex === 'MALE' ? 5 : -161);

    // Activity multiplier
    const multipliers: Record<ActivityLevel, number> = {
      SEDENTARY: 1.2,
      LIGHT: 1.375,
      MODERATE: 1.55,
      VERY_ACTIVE: 1.725,
      EXTRA_ACTIVE: 1.9,
    };
    const tdee = Math.round(bmr * (multipliers[profileForm.activityLevel] || 1.55));

    // Goal adjustment
    let targetCalories = tdee;
    if (profileForm.goalType === 'FAT_LOSS') targetCalories = Math.round(tdee - 450);
    else if (profileForm.goalType === 'MUSCLE_GAIN') targetCalories = Math.round(tdee + 300);
    else if (profileForm.goalType === 'RECOMPOSITION') targetCalories = Math.round(tdee - 200);

    // Protein: ~1.8g to 2.2g per kg body weight
    const targetProtein = Math.round(weight * 1.8);
    // Fat: ~25% of calories / 9
    const targetFat = Math.round((targetCalories * 0.25) / 9);
    // Carbs: remainder calories / 4
    const targetCarbs = Math.round((targetCalories - (targetProtein * 4 + targetFat * 9)) / 4);

    setTargetsForm({
      calories: targetCalories,
      protein: targetProtein,
      carbs: Math.max(100, targetCarbs),
      fat: Math.max(40, targetFat),
      fiber: 30,
      waterMl: 3000,
    });
  };

  const handleSaveProfileAndGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile(profileForm);
    await updateTargets(targetsForm);
    setSavedSuccess('Profile & Nutrition targets saved!');
    setTimeout(() => setSavedSuccess(''), 3000);
  };

  const handleSaveCalibration = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      ...settings,
      servingCalibration: calibrationForm,
    });
    setSavedSuccess('Serving sizes calibrated successfully!');
    setTimeout(() => setSavedSuccess(''), 3000);
  };

  const handleSaveSyncUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setSyncServerUrl(serverUrlInput);
    setSavedSuccess('Sync server URL updated & reconnecting...');
    setTimeout(() => setSavedSuccess(''), 3000);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      let cleanUrl = serverUrlInput.trim().replace(/\/+$/, '');
      if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
        cleanUrl = `http://${cleanUrl}`;
      }
      const startTime = Date.now();
      const res = await fetch(`${cleanUrl}/api/sync/health`, {
        signal: AbortSignal.timeout(4000),
      });
      const latency = Date.now() - startTime;
      if (res.ok) {
        const data = await res.json();
        setTestResult({
          success: true,
          message: `Connected successfully in ${latency}ms! Hub IP: ${data.localIP || 'OK'}, Version: v${data.version}`,
        });
      } else {
        setTestResult({
          success: false,
          message: `Server returned error status ${res.status}`,
        });
      }
    } catch (err) {
      setTestResult({
        success: false,
        message: `Connection failed: ${(err as Error).message}. Check Wi-Fi & Mac server status.`,
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleForceSync = async () => {
    await triggerSync();
    setSavedSuccess('Data synchronized with Mac & Cloud!');
    setTimeout(() => setSavedSuccess(''), 3000);
  };

  const handleExport = async () => {
    await exportUserDataAsJSON();
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = await importUserDataFromJSON(text);
      if (result.success) {
        await refreshData();
        alert('Data imported successfully!');
      } else {
        alert(result.message || 'Failed to parse backup JSON file.');
      }
    } catch (err) {
      alert(`Import error: ${(err as Error).message}`);
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    await resetPersonalLogsOnly();
    await refreshData();
    setIsResetConfirmOpen(false);
    alert('Logged entries reset. Default foods preserved.');
  };

  const handleSeedDemo = async () => {
    await seedDemoData();
    await refreshData();
    setDemoLoadedSuccess(true);
    setTimeout(() => setDemoLoadedSuccess(false), 4000);
  };

  const formatLastSync = (ts: number | null) => {
    if (!ts) return 'Never';
    const secondsAgo = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (secondsAgo < 5) return 'Just now';
    if (secondsAgo < 60) return `${secondsAgo}s ago`;
    const minutesAgo = Math.floor(secondsAgo / 60);
    return `${minutesAgo}m ago`;
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2.5">
            <Settings className="w-6 h-6 text-blue-500" />
            <span>Settings & Workspaces</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage user profiles, biometric targets, serving calibrations, and real-time cross-device sync.
          </p>
        </div>

        {savedSuccess && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-bold animate-fade-in">
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{savedSuccess}</span>
          </div>
        )}
      </div>

      {/* User Space Switcher Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-indigo-500" />
            <span className="font-extrabold text-base text-slate-900 dark:text-slate-100">
              Active Member Workspace (Space)
            </span>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
            Current: {activeUser.toUpperCase()}
          </span>
        </div>
        <p className="text-xs text-slate-500">
          Switch between Vaibhav and Manav. All diaries, weight charts, and targets are saved independently per member space.
        </p>
        <UserSwitcher variant="card" />
      </div>

      {/* Real-time Mac ↔ Android Live Sync Hub Card */}
      <div className="bg-gradient-to-br from-white via-slate-50/50 to-blue-50/30 dark:from-slate-900 dark:via-slate-900/90 dark:to-blue-950/20 rounded-3xl p-5 sm:p-6 border border-blue-200/60 dark:border-blue-900/50 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/60 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <RefreshCw className={`w-4 h-4 ${syncStatus.isSyncing ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  Mac ↔ Android Live Sync Hub
                </h2>
                <span
                  className={`flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                    syncStatus.isConnected
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {syncStatus.isConnected ? (
                    <>
                      <Wifi className="w-3 h-3 text-emerald-500" />
                      Connected (v{syncStatus.version})
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-3 h-3 text-slate-400" />
                      Offline
                    </>
                  )}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Instant bi-directional synchronization between macOS workspace and your Android phone APK over local Wi-Fi.
              </p>
            </div>
          </div>

          <button
            onClick={handleForceSync}
            disabled={syncStatus.isSyncing}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncStatus.isSyncing ? 'animate-spin' : ''}`} />
            <span>{syncStatus.isSyncing ? 'Syncing...' : 'Force Sync Now'}</span>
          </button>
        </div>

        {/* Sync Device Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 flex items-center gap-3">
            <Laptop className="w-5 h-5 text-blue-500 shrink-0" />
            <div>
              <p className="text-[11px] font-medium text-slate-500">Host (macOS)</p>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                Port 4101 (Active)
              </p>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 flex items-center gap-3">
            <Smartphone className="w-5 h-5 text-indigo-500 shrink-0" />
            <div>
              <p className="text-[11px] font-medium text-slate-500">Client (Android APK)</p>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                {syncStatus.isConnected ? 'Connected & Listening' : 'Waiting for Wi-Fi'}
              </p>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <div>
              <p className="text-[11px] font-medium text-slate-500">Last Synced</p>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {formatLastSync(syncStatus.lastSyncTime)}
              </p>
            </div>
          </div>
        </div>

        {/* Server Address Configuration */}
        <form onSubmit={handleSaveSyncUrl} className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Sync Hub Server URL (Mac Wi-Fi IP)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={serverUrlInput}
              onChange={(e) => setServerUrlInput(e.target.value)}
              placeholder="e.g. http://192.168.8.234:4101"
              className="flex-1 px-3 py-2 text-xs font-mono font-medium rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white text-xs font-bold transition-colors"
            >
              Update URL
            </button>
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting}
              className="px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-700 dark:text-blue-300 text-xs font-bold border border-blue-200 dark:border-blue-800 transition-colors"
            >
              {isTesting ? 'Testing...' : 'Test Connection'}
            </button>
          </div>

          {testResult && (
            <div
              className={`text-xs p-2.5 rounded-xl border flex items-center gap-2 ${
                testResult.success
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
              }`}
            >
              {testResult.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
              <span>{testResult.message}</span>
            </div>
          )}

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            💡 <strong>How it works:</strong> Whenever you log meals, weight, or switch user spaces on macOS, this sync hub automatically pushes the updates directly to the installed APK on your phone in real time. Make sure your phone and Mac are connected to the same local Wi-Fi.
          </p>
        </form>
      </div>

      {/* 1. Biometric Profile & Goal Configuration */}
      <form
        onSubmit={handleSaveProfileAndGoals}
        className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-slate-100">
            <User className="w-5 h-5 text-blue-500" />
            <span>Biometric Profile ({profileForm.name})</span>
          </div>

          <button
            type="button"
            onClick={calculateSuggestedTargets}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 text-xs font-bold transition-colors self-start sm:self-auto"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Auto-Calculate Suggested Targets</span>
          </button>
        </div>

        {/* Basic Biometrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Name
            </label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Age
            </label>
            <input
              type="number"
              value={profileForm.age}
              onChange={(e) => setProfileForm({ ...profileForm, age: parseInt(e.target.value, 10) || 20 })}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Height (cm)
            </label>
            <input
              type="number"
              value={profileForm.heightCm}
              onChange={(e) => setProfileForm({ ...profileForm, heightCm: parseInt(e.target.value, 10) || 170 })}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Current Weight (kg)
            </label>
            <input
              type="number"
              step="0.1"
              value={profileForm.weightKg}
              onChange={(e) => setProfileForm({ ...profileForm, weightKg: parseFloat(e.target.value) || 70 })}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Activity & Goal */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Daily Activity Level
            </label>
            <select
              value={profileForm.activityLevel}
              onChange={(e) => setProfileForm({ ...profileForm, activityLevel: e.target.value as ActivityLevel })}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            >
              <option value="SEDENTARY">Sedentary (Desk job, little exercise)</option>
              <option value="LIGHT">Lightly Active (Light exercise 1-3 days)</option>
              <option value="MODERATE">Moderately Active (Exercise 3-5 days)</option>
              <option value="VERY_ACTIVE">Very Active (Heavy training 6-7 days)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Primary Goal
            </label>
            <select
              value={profileForm.goalType}
              onChange={(e) => setProfileForm({ ...profileForm, goalType: e.target.value as GoalType })}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            >
              <option value="FAT_LOSS">Fat Loss (Mild Deficit)</option>
              <option value="RECOMPOSITION">Body Recomposition (Build muscle + lose fat)</option>
              <option value="MUSCLE_GAIN">Muscle Gain (Surplus)</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="CUSTOM">Custom Targets</option>
            </select>
          </div>
        </div>

        {/* Additional Metabolic Targets & Body Measurements */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Goal / Target Weight (kg)
            </label>
            <input
              type="number"
              step="0.5"
              placeholder="e.g. 72.0"
              value={profileForm.targetWeightKg || ''}
              onChange={(e) =>
                setProfileForm({
                  ...profileForm,
                  targetWeightKg: parseFloat(e.target.value) || undefined,
                })
              }
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Body Fat (%)
            </label>
            <input
              type="number"
              step="0.5"
              placeholder="e.g. 18.0"
              value={profileForm.bodyFatPct || ''}
              onChange={(e) =>
                setProfileForm({
                  ...profileForm,
                  bodyFatPct: parseFloat(e.target.value) || undefined,
                })
              }
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Waist Circumference (inches)
            </label>
            <input
              type="number"
              step="0.25"
              placeholder="e.g. 32.0"
              value={profileForm.waistInches || ''}
              onChange={(e) =>
                setProfileForm({
                  ...profileForm,
                  waistInches: parseFloat(e.target.value) || undefined,
                })
              }
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Nutrition Target Overrides */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-100">
            <Target className="w-4 h-4 text-orange-500" />
            <span>Daily Nutrition Targets (Complete Manual Override)</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-bold text-orange-600 dark:text-orange-400 mb-1">
                Calories (kcal)
              </label>
              <input
                type="number"
                step="50"
                value={targetsForm.calories}
                onChange={(e) => setTargetsForm({ ...targetsForm, calories: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 text-sm font-black rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-center"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-600 dark:text-blue-400 mb-1">
                Protein (g)
              </label>
              <input
                type="number"
                step="5"
                value={targetsForm.protein}
                onChange={(e) => setTargetsForm({ ...targetsForm, protein: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 text-sm font-black rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-center"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-600 dark:text-amber-400 mb-1">
                Carbs (g)
              </label>
              <input
                type="number"
                step="10"
                value={targetsForm.carbs}
                onChange={(e) => setTargetsForm({ ...targetsForm, carbs: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 text-sm font-black rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-center"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-rose-600 dark:text-rose-400 mb-1">
                Fat (g)
              </label>
              <input
                type="number"
                step="5"
                value={targetsForm.fat}
                onChange={(e) => setTargetsForm({ ...targetsForm, fat: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 text-sm font-black rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-center"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-emerald-600 dark:text-emerald-400 mb-1">
                Fiber (g)
              </label>
              <input
                type="number"
                step="2"
                value={targetsForm.fiber}
                onChange={(e) => setTargetsForm({ ...targetsForm, fiber: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 text-sm font-black rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-center"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-cyan-600 dark:text-cyan-400 mb-1">
                Water (ml)
              </label>
              <input
                type="number"
                step="250"
                value={targetsForm.waterMl}
                onChange={(e) => setTargetsForm({ ...targetsForm, waterMl: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3 py-2 text-sm font-black rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-center"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-500/20"
        >
          Save Profile & Targets
        </button>
      </form>

      {/* 2. Serving Size Calibration (Section 53) */}
      <form
        onSubmit={handleSaveCalibration}
        className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3">
          <Sliders className="w-4 h-4 text-purple-500" />
          <span>"My Hostel Serving Sizes" Calibration</span>
        </div>
        <p className="text-xs text-slate-500">
          Different hostel canteens use different serving utensils. Configure how many grams or ml equal one ladle, bowl, or glass at your hostel.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Dal Ladle (grams)
            </label>
            <input
              type="number"
              value={calibrationForm.dalLadleGrams}
              onChange={(e) => setCalibrationForm({ ...calibrationForm, dalLadleGrams: parseInt(e.target.value, 10) || 120 })}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Sabzi Ladle (grams)
            </label>
            <input
              type="number"
              value={calibrationForm.sabziLadleGrams}
              onChange={(e) => setCalibrationForm({ ...calibrationForm, sabziLadleGrams: parseInt(e.target.value, 10) || 100 })}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Rice Bowl (grams)
            </label>
            <input
              type="number"
              value={calibrationForm.riceBowlGrams}
              onChange={(e) => setCalibrationForm({ ...calibrationForm, riceBowlGrams: parseInt(e.target.value, 10) || 150 })}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              1 Plain Roti (grams)
            </label>
            <input
              type="number"
              value={calibrationForm.rotiGrams}
              onChange={(e) => setCalibrationForm({ ...calibrationForm, rotiGrams: parseInt(e.target.value, 10) || 35 })}
              className="w-full px-3 py-2 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-500/20"
        >
          Save Serving Calibration
        </button>
      </form>

      {/* 3. Data Backup, Export, Demo Mode & Danger Zone */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3">
          <Download className="w-4 h-4 text-emerald-500" />
          <span>Offline Backup, JSON Export & Demo Data</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Export */}
          <button
            onClick={handleExport}
            className="flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all"
          >
            <Download className="w-4 h-4 text-emerald-500" />
            <span>Export Backup (JSON)</span>
          </button>

          {/* Import */}
          <label className="flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all cursor-pointer">
            <Upload className="w-4 h-4 text-blue-500" />
            <span>Restore Backup (JSON)</span>
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>

          {/* Demo Data Seeder */}
          <button
            onClick={handleSeedDemo}
            className="flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-900/60 hover:bg-indigo-100/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition-all"
          >
            <Sparkles className="w-4 h-4 text-indigo-500" />
            <span>{demoLoadedSuccess ? 'Demo Loaded!' : 'Load Sample 7-Day History'}</span>
          </button>
        </div>

        {/* Danger Zone */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Reset User Logs</span>
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Clears personal meal logs and weights. Food database and hostel menus remain intact.
            </p>
          </div>

          {!isResetConfirmOpen ? (
            <button
              onClick={() => setIsResetConfirmOpen(true)}
              className="px-4 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-100 text-xs font-bold transition-colors"
            >
              Reset Logs
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={handleReset}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/20"
              >
                Confirm Delete All
              </button>
              <button
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
