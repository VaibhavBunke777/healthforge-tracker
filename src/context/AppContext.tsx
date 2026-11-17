import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  db,
  initializeDatabase,
  DBMealLogItem,
  DBDailyMetric,
  DEFAULT_USER_PROFILE,
  DEFAULT_NUTRITION_TARGETS,
  DEFAULT_APP_SETTINGS,
  DEFAULT_VAIBHAV_PROFILE,
  DEFAULT_MANAV_PROFILE,
  DEFAULT_VAIBHAV_TARGETS,
  DEFAULT_MANAV_TARGETS,
  getDefaultMealTemplates,
  getStoredMealTemplates,
  saveStoredMealTemplates,
} from '../database/db';
import { FoodItem, MealType, DayLog, MealTemplate } from '../types/nutrition';
import { UserProfile, NutritionTargets, AppSettings, ActiveUserId, UserAccount, USERS } from '../types/goals';
import { WorkoutLog } from '../types/workout';
import { DEFAULT_FOODS } from '../data/defaultFoods';
import { aggregateNutrition, calculateFoodNutrition, calculateGramsForUnit } from '../utils/nutritionMath';
import { getTodayDateString, calculateStreak } from '../utils/dateUtils';
import confetti from 'canvas-confetti';
import { syncService, SyncStatus } from '../services/syncService';

export type NavTab =
  | 'dashboard'
  | 'diary'
  | 'menu'
  | 'suggestions'
  | 'analytics'
  | 'body'
  | 'micros'
  | 'database'
  | 'calendar'
  | 'settings'
  | 'calculator';

interface AppContextType {
  activeDate: string;
  setActiveDate: (date: string) => void;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  // Multi-user spaces (Vaibhav & Manav)
  activeUser: ActiveUserId;
  setActiveUser: (user: ActiveUserId) => Promise<void>;
  availableUsers: UserAccount[];
  userProfile: UserProfile;
  nutritionTargets: NutritionTargets;
  settings: AppSettings;
  allFoods: FoodItem[];
  mealTemplates: MealTemplate[];
  currentDayMealLogs: DBMealLogItem[];
  currentDayMetrics: DBDailyMetric | null;
  currentDayWorkouts: WorkoutLog[];
  isLoading: boolean;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  refreshData: () => Promise<void>;
  // Actions
  addFoodLog: (item: Omit<DBMealLogItem, 'id' | 'date'>) => Promise<void>;
  addFoodLogsBatch: (items: Omit<DBMealLogItem, 'id' | 'date'>[], targetDate?: string) => Promise<{ count: number; calories: number; protein: number }>;
  updateFoodLog: (item: DBMealLogItem) => Promise<void>;
  deleteFoodLog: (id: string) => Promise<void>;
  updateDailyWater: (waterMl: number) => Promise<void>;
  updateDailyWeight: (weightKg?: number, waistInches?: number, steps?: number, targetDate?: string, targetUserId?: ActiveUserId) => Promise<void>;
  deleteDailyWeight: (targetDate: string, targetUserId?: ActiveUserId) => Promise<void>;
  saveWorkout: (workout: WorkoutLog) => Promise<void>;
  deleteWorkout: (id: string) => Promise<void>;
  updateProfile: (profile: UserProfile) => Promise<void>;
  updateTargets: (targets: NutritionTargets) => Promise<void>;
  updateSettings: (settings: AppSettings) => Promise<void>;
  saveCustomFood: (food: FoodItem) => Promise<void>;
  toggleFavoriteFood: (foodId: string) => Promise<void>;
  copyMealLogsToDate: (items: DBMealLogItem[], targetDate: string, targetMealType?: MealType, targetUserId?: ActiveUserId) => Promise<void>;
  copyMealToUser: (items: DBMealLogItem[], targetUserId: ActiveUserId, targetDate?: string, targetMealType?: MealType) => Promise<{ count: number; calories: number; protein: number }>;
  // Meal Templates
  saveMealTemplate: (template: Omit<MealTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<MealTemplate>;
  deleteMealTemplate: (id: string) => Promise<void>;
  logMealTemplate: (template: MealTemplate, targetMealType?: MealType, scaleFactor?: number, targetDate?: string) => Promise<{ count: number; calories: number; protein: number }>;
  isTemplatesModalOpen: boolean;
  templatesModalMeal: MealType;
  openTemplatesModal: (defaultMealType?: MealType) => void;
  closeTemplatesModal: () => void;
  // Modal states
  addFoodModalMeal: MealType | null;
  openAddFoodModal: (mealType: MealType) => void;
  closeAddFoodModal: () => void;
  isLogWeightModalOpen: boolean;
  logWeightModalParams?: { date?: string; userId?: ActiveUserId };
  openLogWeightModal: (initialDate?: string, initialUserId?: ActiveUserId) => void;
  closeLogWeightModal: () => void;
  // Streaks
  streaks: {
    loggingStreak: number;
    proteinStreak: number;
    workoutStreak: number;
    waterStreak: number;
  };
  // Real-time Mac ↔ Android Sync
  syncStatus: SyncStatus;
  triggerSync: () => Promise<void>;
  setSyncServerUrl: (url: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeUser, setActiveUserState] = useState<ActiveUserId>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('healthforge_active_user') : null;
    return saved === 'manav' ? 'manav' : 'vaibhav';
  });

  const [activeDate, setActiveDate] = useState<string>(getTodayDateString());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_VAIBHAV_PROFILE);
  const [nutritionTargets, setNutritionTargets] = useState<NutritionTargets>(DEFAULT_VAIBHAV_TARGETS);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [theme, setThemeState] = useState<'light' | 'dark'>('dark');

  const [allFoods, setAllFoods] = useState<FoodItem[]>(DEFAULT_FOODS);
  const [mealTemplates, setMealTemplates] = useState<MealTemplate[]>(() => getDefaultMealTemplates());
  const [currentDayMealLogs, setCurrentDayMealLogs] = useState<DBMealLogItem[]>([]);
  const [currentDayMetrics, setCurrentDayMetrics] = useState<DBDailyMetric | null>(null);
  const [currentDayWorkouts, setCurrentDayWorkouts] = useState<WorkoutLog[]>([]);

  // Sync state
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() => syncService.getStatus());

  // Modal control states
  const [addFoodModalMeal, setAddFoodModalMeal] = useState<MealType | null>(null);
  const [isLogWeightModalOpen, setIsLogWeightModalOpen] = useState<boolean>(false);
  const [logWeightModalParams, setLogWeightModalParams] = useState<{ date?: string; userId?: ActiveUserId } | undefined>(undefined);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState<boolean>(false);
  const [templatesModalMeal, setTemplatesModalMeal] = useState<MealType>('LUNCH');
  const [streaks, setStreaks] = useState({ loggingStreak: 0, proteinStreak: 0, workoutStreak: 0, waterStreak: 0 });

  const openLogWeightModal = (initialDate?: string, initialUserId?: ActiveUserId) => {
    setLogWeightModalParams({ date: initialDate, userId: initialUserId });
    setIsLogWeightModalOpen(true);
  };
  const closeLogWeightModal = () => {
    setIsLogWeightModalOpen(false);
    setLogWeightModalParams(undefined);
  };

  const openTemplatesModal = (defaultMeal: MealType = 'LUNCH') => {
    setTemplatesModalMeal(defaultMeal);
    setIsTemplatesModalOpen(true);
  };
  const closeTemplatesModal = () => {
    setIsTemplatesModalOpen(false);
  };

  // Sync status listener
  useEffect(() => {
    const unsubscribeStatus = syncService.onStatusChange((newStatus) => {
      setSyncStatus(newStatus);
    });
    return () => unsubscribeStatus();
  }, []);

  // Initialize DB & load data & start sync
  useEffect(() => {
    let unsubscribeData: (() => void) | null = null;

    const init = async () => {
      setIsLoading(true);
      await initializeDatabase();
      await loadInitialData(activeUser);
      setIsLoading(false);

      // Start Sync Service
      await syncService.start();

      // Subscribe to remote real-time updates from Mac / Android
      unsubscribeData = syncService.onDataUpdated(async () => {
        await loadInitialData(activeUser);
        await loadDayData(activeDate, activeUser);
      });
    };

    init();

    return () => {
      if (unsubscribeData) unsubscribeData();
    };
  }, []);

  // Sync theme to DOM
  const setTheme = (newTheme: 'light' | 'dark') => {
    setThemeState(newTheme);
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const loadTemplates = async (user: ActiveUserId = activeUser) => {
    try {
      const templates = await getStoredMealTemplates();
      const filtered = templates
        .filter((t) => !t.userId || t.userId === 'shared' || t.userId === user)
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      setMealTemplates(filtered.length > 0 ? filtered : getDefaultMealTemplates());
    } catch {
      setMealTemplates(getDefaultMealTemplates());
    }
  };

  const loadInitialData = async (user: ActiveUserId = activeUser) => {
    try {
      const [foods, userProfileDoc, userTargetsDoc, fallbackProfile, fallbackTargets, storedSettings] = await Promise.all([
        db.foods.toArray(),
        db.profile.get(user),
        db.targets.get(user),
        db.profile.get('current'),
        db.targets.get('current'),
        db.settings.get('current'),
      ]);

      const defaultProfile = user === 'manav' ? DEFAULT_MANAV_PROFILE : DEFAULT_VAIBHAV_PROFILE;
      const defaultTargets = user === 'manav' ? DEFAULT_MANAV_TARGETS : DEFAULT_VAIBHAV_TARGETS;

      const profile = userProfileDoc || fallbackProfile || defaultProfile;
      const targets = userTargetsDoc || fallbackTargets || defaultTargets;

      if (foods && foods.length > 0) {
        setAllFoods(foods);
      }
      setUserProfile(profile);
      setNutritionTargets(targets);

      if (storedSettings) {
        setSettings(storedSettings);
        setTheme(storedSettings.theme === 'light' ? 'light' : 'dark');
      } else {
        setTheme('dark');
      }

      await loadTemplates(user);
      await loadDayData(activeDate, user, targets);
      await calculateStreaks(user);
    } catch (err) {
      console.error('Error loading data:', err);
    }
  };

  // Switch between Vaibhav and Manav spaces
  const setActiveUser = async (newUserId: ActiveUserId) => {
    if (newUserId === activeUser) return;
    setActiveUserState(newUserId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('healthforge_active_user', newUserId);
    }

    // Load profile & targets for new user
    const [newProfile, newTargets] = await Promise.all([
      db.profile.get(newUserId),
      db.targets.get(newUserId),
    ]);

    const resolvedProfile = newProfile || (newUserId === 'manav' ? DEFAULT_MANAV_PROFILE : DEFAULT_VAIBHAV_PROFILE);
    const resolvedTargets = newTargets || (newUserId === 'manav' ? DEFAULT_MANAV_TARGETS : DEFAULT_VAIBHAV_TARGETS);

    setUserProfile(resolvedProfile);
    setNutritionTargets(resolvedTargets);

    // Reload day data, templates & streaks for new user
    await loadTemplates(newUserId);
    await loadDayData(activeDate, newUserId, resolvedTargets);
    await calculateStreaks(newUserId);

    syncService.triggerPush();
  };

  // Whenever activeDate changes, load day-specific data for current user
  useEffect(() => {
    loadDayData(activeDate, activeUser);
  }, [activeDate, activeUser]);

  const loadDayData = async (dateStr: string, user: ActiveUserId = activeUser, targetsOverride?: NutritionTargets) => {
    try {
      const allMeals = await db.mealLogs.where('date').equals(dateStr).toArray();
      const userMeals = allMeals.filter((m) => {
        if (m.userId) return m.userId === user;
        return user === 'vaibhav';
      });

      const metricKey = `${user}_${dateStr}`;
      let metrics = await db.dailyMetrics.get(metricKey);
      if (!metrics && user === 'vaibhav') {
        metrics = await db.dailyMetrics.get(dateStr);
      }

      const workouts = await db.workouts.where('date').equals(dateStr).toArray();

      setCurrentDayMealLogs(userMeals);
      setCurrentDayMetrics(metrics || null);
      setCurrentDayWorkouts(workouts);

      const targets = targetsOverride || nutritionTargets;
      const totals = aggregateNutrition(userMeals);

      if (totals.protein >= targets.protein && userMeals.length > 0) {
        // protein goal met
      }
    } catch (err) {
      console.error('Error loading day data:', err);
    }
  };

  const calculateStreaks = async (user: ActiveUserId = activeUser) => {
    try {
      const today = getTodayDateString();
      const userTargets = (await db.targets.get(user)) || (user === 'manav' ? DEFAULT_MANAV_TARGETS : DEFAULT_VAIBHAV_TARGETS);

      const allMeals = await db.mealLogs.toArray();
      const userMeals = allMeals.filter((m) => {
        if (m.userId) return m.userId === user;
        return user === 'vaibhav';
      });

      const mealsByDate: Record<string, DBMealLogItem[]> = {};
      userMeals.forEach((m) => {
        if (!mealsByDate[m.date]) mealsByDate[m.date] = [];
        mealsByDate[m.date].push(m);
      });

      const logStreak = calculateStreak(today, (d: string) => !!mealsByDate[d] && mealsByDate[d].length > 0);

      const protStreak = calculateStreak(today, (d: string) => {
        const meals = mealsByDate[d] || [];
        const totals = aggregateNutrition(meals);
        return totals.protein >= userTargets.protein;
      });

      const allWorkouts = await db.workouts.toArray();
      const workoutsByDate: Record<string, boolean> = {};
      allWorkouts.forEach((w) => {
        workoutsByDate[w.date] = true;
      });
      const wStreak = calculateStreak(today, (d: string) => !!workoutsByDate[d]);

      const allMetrics = await db.dailyMetrics.toArray();
      const metricsByDate: Record<string, DBDailyMetric> = {};
      allMetrics.forEach((m) => {
        if (m.userId === user) {
          const datePart = m.date.includes('_') ? m.date.split('_')[1] : m.date;
          metricsByDate[datePart] = m;
        } else if (!m.userId && user === 'vaibhav') {
          metricsByDate[m.date] = m;
        }
      });
      const waterStreak = calculateStreak(today, (d: string) => {
        const met = metricsByDate[d];
        return !!met && met.waterMl >= (userTargets.waterMl || 3000);
      });

      setStreaks({
        loggingStreak: logStreak,
        proteinStreak: protStreak,
        workoutStreak: wStreak,
        waterStreak,
      });
    } catch (e) {
      console.error('Streak calculation failed:', e);
    }
  };

  const refreshData = async () => {
    await syncService.fullSync();
    await loadInitialData(activeUser);
    await loadDayData(activeDate, activeUser);
  };

  const triggerSync = async () => {
    await syncService.fullSync();
  };

  const setSyncServerUrl = (url: string) => {
    syncService.setServerUrl(url);
  };

  // Add meal item
  const addFoodLog = async (item: Omit<DBMealLogItem, 'id' | 'date'>) => {
    const id = `log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const fullItem: DBMealLogItem = {
      ...item,
      id,
      date: activeDate,
      userId: activeUser,
    };
    await db.mealLogs.put(fullItem);
    await loadDayData(activeDate, activeUser);
    await calculateStreaks(activeUser);

    syncService.triggerPush();

    // Check if daily protein target reached
    const updatedMeals = [...currentDayMealLogs, fullItem];
    const totals = aggregateNutrition(updatedMeals);
    if (totals.protein >= nutritionTargets.protein && totals.protein - item.nutrition.protein < nutritionTargets.protein) {
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
    }
  };

  // Batch add meal items (used by Smart Plate Combos & Batch Logger)
  const addFoodLogsBatch = async (
    items: Omit<DBMealLogItem, 'id' | 'date'>[],
    targetDate: string = activeDate
  ) => {
    if (items.length === 0) return { count: 0, calories: 0, protein: 0 };

    const now = Date.now();
    const prevTotals = aggregateNutrition(currentDayMealLogs);
    const fullItems: DBMealLogItem[] = items.map((item, idx) => ({
      ...item,
      id: `log_${now}_${idx}_${Math.random().toString(36).substr(2, 5)}`,
      date: targetDate,
      userId: activeUser,
    }));

    await db.mealLogs.bulkPut(fullItems);
    if (targetDate === activeDate) {
      await loadDayData(activeDate, activeUser);
    }
    await calculateStreaks(activeUser);
    syncService.triggerPush();

    const batchTotals = aggregateNutrition(fullItems);
    if (
      targetDate === activeDate &&
      prevTotals.protein < nutritionTargets.protein &&
      prevTotals.protein + batchTotals.protein >= nutritionTargets.protein
    ) {
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
    }

    return {
      count: fullItems.length,
      calories: Math.round(batchTotals.calories),
      protein: Number(batchTotals.protein.toFixed(1)),
    };
  };

  // Update meal item
  const updateFoodLog = async (item: DBMealLogItem) => {
    const itemToSave: DBMealLogItem = {
      ...item,
      userId: item.userId || activeUser,
    };
    await db.mealLogs.put(itemToSave);
    await loadDayData(activeDate, activeUser);
    await calculateStreaks(activeUser);

    syncService.triggerPush();

    // Check if daily protein target reached
    const prevTotals = aggregateNutrition(currentDayMealLogs);
    const updatedMeals = currentDayMealLogs.map((m) => (m.id === item.id ? itemToSave : m));
    const totals = aggregateNutrition(updatedMeals);
    if (totals.protein >= nutritionTargets.protein && prevTotals.protein < nutritionTargets.protein) {
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
    }
  };

  // Delete meal item
  const deleteFoodLog = async (id: string) => {
    await db.mealLogs.delete(id);
    await loadDayData(activeDate, activeUser);
    await calculateStreaks(activeUser);
    syncService.triggerPush();
  };

  // Update water
  const updateDailyWater = async (waterMl: number) => {
    const metricKey = `${activeUser}_${activeDate}`;
    const existing =
      currentDayMetrics || {
        date: metricKey,
        userId: activeUser,
        waterMl: 0,
        waterTargetMl: nutritionTargets.waterMl || 3000,
        updatedAt: new Date().toISOString(),
      };

    const updated: DBDailyMetric = {
      ...existing,
      date: metricKey,
      userId: activeUser,
      waterMl: Math.max(0, waterMl),
      updatedAt: new Date().toISOString(),
    };

    await db.dailyMetrics.put(updated);
    if (activeUser === 'vaibhav') {
      await db.dailyMetrics.put({ ...updated, date: activeDate });
    }
    setCurrentDayMetrics(updated);
    await calculateStreaks(activeUser);
    syncService.triggerPush();
  };

  // Update body weight & measurements
  const updateDailyWeight = async (
    weightKg?: number,
    waistInches?: number,
    steps?: number,
    targetDate: string = activeDate,
    targetUserId: ActiveUserId = activeUser
  ) => {
    const metricKey = `${targetUserId}_${targetDate}`;
    const existing =
      (await db.dailyMetrics.get(metricKey)) ||
      (targetUserId === activeUser && targetDate === activeDate ? currentDayMetrics : null) || {
        date: metricKey,
        userId: targetUserId,
        waterMl: 0,
        waterTargetMl: nutritionTargets.waterMl || 3000,
        updatedAt: new Date().toISOString(),
      };

    const updated: DBDailyMetric = {
      ...existing,
      date: metricKey,
      userId: targetUserId,
      weightKg: weightKg !== undefined ? weightKg : existing.weightKg,
      waistInches: waistInches !== undefined ? waistInches : existing.waistInches,
      steps: steps !== undefined ? steps : existing.steps,
      updatedAt: new Date().toISOString(),
    };

    await db.dailyMetrics.put(updated);
    if (targetUserId === 'vaibhav') {
      await db.dailyMetrics.put({ ...updated, date: targetDate });
    }

    if (targetUserId === activeUser && targetDate === activeDate) {
      setCurrentDayMetrics(updated);
    }
    syncService.triggerPush();
  };

  // Delete / clear daily weight entry
  const deleteDailyWeight = async (
    targetDate: string,
    targetUserId: ActiveUserId = activeUser
  ) => {
    const metricKey = `${targetUserId}_${targetDate}`;
    const existing = await db.dailyMetrics.get(metricKey);
    if (existing) {
      const updated: DBDailyMetric = {
        ...existing,
        weightKg: undefined,
        updatedAt: new Date().toISOString(),
      };
      await db.dailyMetrics.put(updated);
      if (targetUserId === 'vaibhav') {
        await db.dailyMetrics.put({ ...updated, date: targetDate });
      }
      if (targetUserId === activeUser && targetDate === activeDate) {
        setCurrentDayMetrics(updated);
      }
      syncService.triggerPush();
    }
  };

  // Save workout
  const saveWorkout = async (workout: WorkoutLog) => {
    await db.workouts.put(workout);
    await loadDayData(activeDate, activeUser);
    await calculateStreaks(activeUser);
    confetti({ particleCount: 60, spread: 50, origin: { y: 0.7 } });
    syncService.triggerPush();
  };

  const deleteWorkout = async (id: string) => {
    await db.workouts.delete(id);
    await loadDayData(activeDate, activeUser);
    await calculateStreaks(activeUser);
    syncService.triggerPush();
  };

  // Profile & Targets
  const updateProfile = async (newProfile: UserProfile) => {
    setUserProfile(newProfile);
    await db.profile.put({ ...newProfile, id: activeUser });
    if (activeUser === 'vaibhav') {
      await db.profile.put({ ...newProfile, id: 'current' });
    }
    syncService.triggerPush();
  };

  const updateTargets = async (newTargets: NutritionTargets) => {
    setNutritionTargets(newTargets);
    await db.targets.put({ ...newTargets, id: activeUser });
    if (activeUser === 'vaibhav') {
      await db.targets.put({ ...newTargets, id: 'current' });
    }
    syncService.triggerPush();
  };

  const updateSettings = async (newSettings: AppSettings) => {
    setSettings(newSettings);
    await db.settings.put({ ...newSettings, id: 'current' });
    setTheme(newSettings.theme === 'light' ? 'light' : 'dark');
    syncService.triggerPush();
  };

  const saveCustomFood = async (food: FoodItem) => {
    await db.foods.put(food);
    const foods = await db.foods.toArray();
    setAllFoods(foods);
    syncService.triggerPush();
  };

  const toggleFavoriteFood = async (foodId: string) => {
    const favs = settings.favoriteFoods.includes(foodId)
      ? settings.favoriteFoods.filter((id) => id !== foodId)
      : [...settings.favoriteFoods, foodId];

    const updatedSettings = { ...settings, favoriteFoods: favs };
    await updateSettings(updatedSettings);
  };

  const copyMealLogsToDate = async (
    items: DBMealLogItem[],
    targetDate: string,
    targetMealType?: MealType,
    targetUserId?: ActiveUserId
  ) => {
    const destUser = targetUserId || activeUser;
    const newItems: DBMealLogItem[] = items.map((m) => ({
      ...m,
      id: `copy_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      date: targetDate,
      userId: destUser,
      mealType: targetMealType || m.mealType,
      loggedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }));

    await db.mealLogs.bulkAdd(newItems);
    if (targetDate === activeDate && destUser === activeUser) {
      await loadDayData(activeDate, activeUser);
    }
    await calculateStreaks(destUser);
    syncService.triggerPush();
  };

  // Dedicated feature to copy meals directly to another user's database
  const copyMealToUser = async (
    items: DBMealLogItem[],
    targetUserId: ActiveUserId,
    targetDate: string = activeDate,
    targetMealType?: MealType
  ) => {
    if (items.length === 0) {
      return { count: 0, calories: 0, protein: 0 };
    }

    const newItems: DBMealLogItem[] = items.map((m) => ({
      ...m,
      id: `share_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      date: targetDate,
      userId: targetUserId,
      mealType: targetMealType || m.mealType,
      loggedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }));

    await db.mealLogs.bulkAdd(newItems);
    await calculateStreaks(targetUserId);
    syncService.triggerPush();

    const totals = aggregateNutrition(newItems);
    return {
      count: newItems.length,
      calories: Math.round(totals.calories),
      protein: Math.round(totals.protein),
    };
  };

  // Save or update a Meal Template
  const saveMealTemplate = async (
    templateInput: Omit<MealTemplate, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ): Promise<MealTemplate> => {
    const now = new Date().toISOString();
    const id = templateInput.id || `tpl_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const existingList = await getStoredMealTemplates();
    const existing = existingList.find((t) => t.id === id);

    const fullTemplate: MealTemplate = {
      ...templateInput,
      id,
      userId: templateInput.userId || 'shared',
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    const nextList = [fullTemplate, ...existingList.filter((t) => t.id !== id)];
    await saveStoredMealTemplates(nextList);
    setMealTemplates(nextList);
    syncService.triggerPush();
    return fullTemplate;
  };

  // Delete a Meal Template
  const deleteMealTemplate = async (id: string) => {
    const existingList = await getStoredMealTemplates();
    const nextList = existingList.filter((t) => t.id !== id);
    await saveStoredMealTemplates(nextList);
    setMealTemplates(nextList);
    syncService.triggerPush();
  };

  // Log all items from a Meal Template with optional portion scaling
  const logMealTemplate = async (
    template: MealTemplate,
    targetMealType?: MealType,
    scaleFactor: number = 1,
    targetDate: string = activeDate
  ) => {
    const mealTypeToUse = targetMealType || template.defaultMealType;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const factor = Math.max(0.25, scaleFactor);

    const itemsToLog: Omit<DBMealLogItem, 'id' | 'date'>[] = template.items.map((item) => {
      const food = allFoods.find((f) => f.id === item.foodId);
      const scaledQty = Number((item.quantity * factor).toFixed(2));
      const scaledGrams = food
        ? Math.round(calculateGramsForUnit(food, item.unit, scaledQty, settings.servingCalibration))
        : Math.round(item.grams * factor);

      const scaledNutrition = food
        ? calculateFoodNutrition(food, scaledQty, item.unit, item.oilLevel || 'Normal', undefined, settings.servingCalibration)
        : {
            ...item.nutrition,
            calories: Math.round(item.nutrition.calories * factor),
            protein: Number((item.nutrition.protein * factor).toFixed(1)),
            carbs: Number((item.nutrition.carbs * factor).toFixed(1)),
            fat: Number((item.nutrition.fat * factor).toFixed(1)),
            fiber: Number(((item.nutrition.fiber || 0) * factor).toFixed(1)),
          };

      return {
        foodId: item.foodId,
        foodName: item.foodName,
        dietType: item.dietType,
        mealType: mealTypeToUse,
        quantity: scaledQty,
        unit: item.unit,
        grams: scaledGrams,
        oilLevel: item.oilLevel || 'Normal',
        nutrition: scaledNutrition,
        loggedAt: nowTime,
      };
    });

    return addFoodLogsBatch(itemsToLog, targetDate);
  };

  return (
    <AppContext.Provider
      value={{
        activeDate,
        setActiveDate,
        activeTab,
        setActiveTab,
        activeUser,
        setActiveUser,
        availableUsers: USERS,
        userProfile,
        nutritionTargets,
        settings,
        allFoods,
        mealTemplates,
        currentDayMealLogs,
        currentDayMetrics,
        currentDayWorkouts,
        isLoading,
        theme,
        setTheme,
        refreshData,
        addFoodLog,
        addFoodLogsBatch,
        updateFoodLog,
        deleteFoodLog,
        updateDailyWater,
        updateDailyWeight,
        deleteDailyWeight,
        saveWorkout,
        deleteWorkout,
        updateProfile,
        updateTargets,
        updateSettings,
        saveCustomFood,
        toggleFavoriteFood,
        copyMealLogsToDate,
        copyMealToUser,
        saveMealTemplate,
        deleteMealTemplate,
        logMealTemplate,
        isTemplatesModalOpen,
        templatesModalMeal,
        openTemplatesModal,
        closeTemplatesModal,
        addFoodModalMeal,
        openAddFoodModal: (mealType: MealType) => setAddFoodModalMeal(mealType),
        closeAddFoodModal: () => setAddFoodModalMeal(null),
        isLogWeightModalOpen,
        logWeightModalParams,
        openLogWeightModal,
        closeLogWeightModal,
        streaks,
        syncStatus,
        triggerSync,
        setSyncServerUrl,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
