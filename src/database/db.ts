import Dexie, { Table } from 'dexie';
import { FoodItem, LoggedFoodItem, DayLog, MealTemplate, MealTemplateItem, ServingUnit } from '../types/nutrition';
import { UserProfile, NutritionTargets, AppSettings, ActiveUserId } from '../types/goals';
import { WorkoutLog, StrengthPR } from '../types/workout';
import { DEFAULT_FOODS } from '../data/defaultFoods';
import { getTodayDateString } from '../utils/dateUtils';
import { calculateFoodNutrition, calculateGramsForUnit, aggregateNutrition } from '../utils/nutritionMath';

export interface DBMealLogItem extends LoggedFoodItem {
  date: string; // YYYY-MM-DD
  userId?: ActiveUserId;
}

export interface DBDailyMetric {
  date: string; // Primary key YYYY-MM-DD or `${userId}_${date}`
  userId?: ActiveUserId;
  weightKg?: number;
  waistInches?: number;
  steps?: number;
  waterMl: number;
  waterTargetMl: number;
  notes?: string;
  updatedAt: string;
}

export class HealthTrackerDB extends Dexie {
  foods!: Table<FoodItem, string>;
  mealLogs!: Table<DBMealLogItem, string>;
  dailyMetrics!: Table<DBDailyMetric, string>;
  workouts!: Table<WorkoutLog, string>;
  strengthPRs!: Table<StrengthPR, string>;
  profile!: Table<UserProfile & { id: string }, string>;
  targets!: Table<NutritionTargets & { id: string }, string>;
  settings!: Table<AppSettings & { id: string }, string>;

  constructor() {
    super('HealthForgeDB');

    this.version(1).stores({
      foods: 'id, name, category, dietType, isHostelMenu, confidence',
      mealLogs: 'id, date, mealType, foodId, loggedAt',
      dailyMetrics: 'date',
      workouts: 'id, date, type',
      strengthPRs: 'exerciseName',
      profile: 'id',
      targets: 'id',
      settings: 'id',
    });

    this.version(2).stores({
      mealLogs: 'id, date, userId, mealType, foodId, loggedAt',
    });
  }
}

export const db = new HealthTrackerDB();

// Default configuration constants for Vaibhav and Manav
export const DEFAULT_VAIBHAV_PROFILE: UserProfile = {
  name: 'Vaibhav',
  age: 21,
  heightCm: 175,
  weightKg: 78.5,
  sex: 'MALE',
  activityLevel: 'MODERATE',
  trainingDaysPerWeek: 5,
  dailyStepTarget: 10000,
  goalType: 'RECOMPOSITION',
  targetWeightKg: 74.0,
  bodyFatPct: 18.0,
  waistInches: 32.0,
};

export const DEFAULT_MANAV_PROFILE: UserProfile = {
  name: 'Manav',
  age: 21,
  heightCm: 176,
  weightKg: 74.0,
  sex: 'MALE',
  activityLevel: 'MODERATE',
  trainingDaysPerWeek: 5,
  dailyStepTarget: 10000,
  goalType: 'FAT_LOSS',
  targetWeightKg: 69.0,
  bodyFatPct: 17.0,
  waistInches: 31.0,
};

export const DEFAULT_USER_PROFILE: UserProfile = DEFAULT_VAIBHAV_PROFILE;

export const DEFAULT_VAIBHAV_TARGETS: NutritionTargets = {
  calories: 2200,
  protein: 140,
  carbs: 250,
  fat: 70,
  fiber: 30,
  waterMl: 3000,
};

export const DEFAULT_MANAV_TARGETS: NutritionTargets = {
  calories: 2100,
  protein: 135,
  carbs: 240,
  fat: 65,
  fiber: 30,
  waterMl: 3000,
};

export const DEFAULT_NUTRITION_TARGETS: NutritionTargets = DEFAULT_VAIBHAV_TARGETS;

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'dark',
  servingCalibration: {
    ladleGrams: 120,
    bowlGrams: 180,
    glassMl: 250,
    cupMl: 150,
    rotiGrams: 35,
    parathaGrams: 80,
    riceBowlGrams: 150,
    dalLadleGrams: 120,
    sabziLadleGrams: 100,
  },
  quickAddFoods: [
    'fruit_apple',
    'fruit_orange',
    'fruit_watermelon_slice',
    'fruit_casaba_melon_slice',
    'fruit_dragonfruit_slice',
    'fruit_guava',
    'fruit_pomegranate',
    'fruit_dragonfruit',
    'staple_banana',
    'staple_milk_untoned',
    'staple_bread_butter',
    'staple_bread_jam',
    'staple_bread_peanut_butter',
    'staple_bread_nutella',
    'snack_orbit_chewing_gum',
    'snack_yogabar_chocolate_chunk_nut',
    'snack_yogabar_nuts_seeds',
    'snack_yogabar_orange_cashew',
    'snack_yogabar_vanilla_almond',
    'snack_haldiram_faradi_chewda',
    'side_tomato_salad',
    'staple_omelette',
    'staple_boiled_egg_whole',
    'staple_egg_white',
    'staple_roti_plain',
    'mon_dal_tadka',
    'staple_rice_plain',
    'staple_whey_protein',
    'staple_curd',
  ],
  favoriteFoods: [
    'fruit_apple',
    'fruit_orange',
    'fruit_watermelon_slice',
    'fruit_casaba_melon_slice',
    'fruit_dragonfruit_slice',
    'fruit_guava',
    'fruit_pomegranate',
    'fruit_dragonfruit',
    'staple_banana',
    'staple_milk_untoned',
    'staple_bread_butter',
    'staple_bread_peanut_butter',
    'staple_bread_jam',
    'staple_bread_nutella',
    'snack_orbit_chewing_gum',
    'snack_haldiram_faradi_chewda',
    'side_tomato_salad',
    'staple_omelette',
    'staple_egg_white',
    'staple_boiled_egg_whole',
    'staple_whey_protein',
    'staple_roti_plain',
    'mon_dal_tadka',
  ],
  recentFoods: [],
  onboardingCompleted: true,
  cleanEatingMode: true,
};

function buildTemplateItem(foodId: string, quantity: number, unit: ServingUnit): MealTemplateItem | null {
  const food = DEFAULT_FOODS.find((f) => f.id === foodId);
  if (!food) return null;
  const grams = Math.round(calculateGramsForUnit(food, unit, quantity, DEFAULT_APP_SETTINGS.servingCalibration));
  const nutrition = calculateFoodNutrition(food, quantity, unit, 'Normal', undefined, DEFAULT_APP_SETTINGS.servingCalibration);
  return {
    foodId: food.id,
    foodName: food.name,
    dietType: food.dietType,
    quantity,
    unit,
    grams,
    oilLevel: 'Normal',
    nutrition,
  };
}

export function getDefaultMealTemplates(): MealTemplate[] {
  const now = '2026-09-04T08:00:00.000Z';
  const defs: {
    id: string;
    name: string;
    description: string;
    defaultMealType: 'BREAKFAST' | 'LUNCH' | 'TIFFIN' | 'DINNER';
    tags: string[];
    specs: { foodId: string; quantity: number; unit: ServingUnit }[];
  }[] = [
    {
      id: 'tpl_high_protein_breakfast',
      name: 'High-Protein Hostel Egg & Banana Breakfast',
      description: '4 Egg Whites, 1 Whole Boiled Egg, 1 Banana & Untoned Milk for lean morning protein.',
      defaultMealType: 'BREAKFAST',
      tags: ['High Protein', 'Hostel Staple', 'Morning'],
      specs: [
        { foodId: 'staple_egg_white', quantity: 4, unit: 'egg_white' },
        { foodId: 'staple_boiled_egg_whole', quantity: 1, unit: 'egg' },
        { foodId: 'staple_banana', quantity: 1, unit: 'piece' },
        { foodId: 'staple_milk_untoned', quantity: 1, unit: 'glass' },
      ],
    },
    {
      id: 'tpl_balanced_hostel_thali',
      name: 'Standard Balanced Hostel Lunch Thali',
      description: '3 Plain Rotis, 2 Ladles Dal Tadka, 1 Bowl Curd & Cucumber Salad.',
      defaultMealType: 'LUNCH',
      tags: ['Balanced Thali', 'Veg', 'Gut Health'],
      specs: [
        { foodId: 'staple_roti_plain', quantity: 3, unit: 'roti' },
        { foodId: 'mon_dal_tadka', quantity: 2, unit: 'ladle' },
        { foodId: 'staple_curd', quantity: 1, unit: 'bowl' },
        { foodId: 'side_cucumber_salad', quantity: 1, unit: 'serving' },
      ],
    },
    {
      id: 'tpl_post_workout_stack',
      name: 'Post-Workout Whey & PB Toast Stack',
      description: '1 Scoop Whey Protein, 1 Banana & 1 Bread Peanut Butter for fast recovery.',
      defaultMealType: 'TIFFIN',
      tags: ['Post-Workout', 'Fast Recovery', 'High Protein'],
      specs: [
        { foodId: 'staple_whey_protein', quantity: 1, unit: 'scoop' },
        { foodId: 'staple_banana', quantity: 1, unit: 'piece' },
        { foodId: 'staple_bread_peanut_butter', quantity: 1, unit: 'serving' },
      ],
    },
    {
      id: 'tpl_lean_recomp_dinner',
      name: 'Lean Recomp Dinner Plate',
      description: '2 Plain Rotis, 1.5 Ladles Dal Tadka, 3 Egg Whites & Tomato-Cucumber Salad.',
      defaultMealType: 'DINNER',
      tags: ['Lean Cut', 'High Protein', 'Low Calorie'],
      specs: [
        { foodId: 'staple_roti_plain', quantity: 2, unit: 'roti' },
        { foodId: 'mon_dal_tadka', quantity: 1.5, unit: 'ladle' },
        { foodId: 'staple_egg_white', quantity: 3, unit: 'egg_white' },
        { foodId: 'side_tomato_salad', quantity: 1, unit: 'serving' },
      ],
    },
  ];

  return defs.map((d) => {
    const items = d.specs
      .map((s) => buildTemplateItem(s.foodId, s.quantity, s.unit))
      .filter((item): item is MealTemplateItem => item !== null);
    const totalNutrition = aggregateNutrition(
      items.map((it, idx) => ({
        ...it,
        id: `tmp_${idx}`,
        mealType: d.defaultMealType,
        loggedAt: '12:00',
      }))
    );
    return {
      id: d.id,
      name: d.name,
      description: d.description,
      defaultMealType: d.defaultMealType,
      userId: 'shared',
      items,
      totalNutrition,
      tags: d.tags,
      isDefault: true,
      createdAt: now,
      updatedAt: now,
    };
  });
}

const MEAL_TEMPLATES_SETTINGS_KEY = 'meal_templates_store_v1';
const MEAL_TEMPLATES_LS_KEY = 'healthforge_meal_templates_v1';

export async function getStoredMealTemplates(): Promise<MealTemplate[]> {
  try {
    const doc = (await db.settings.get(MEAL_TEMPLATES_SETTINGS_KEY)) as any;
    if (doc && Array.isArray(doc.templates)) {
      return doc.templates;
    }
  } catch {
    // Fallback to localStorage if DB is busy
  }

  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(MEAL_TEMPLATES_LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore parse error
    }
  }

  const defaults = getDefaultMealTemplates();
  await saveStoredMealTemplates(defaults);
  return defaults;
}

export async function saveStoredMealTemplates(templates: MealTemplate[]): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(MEAL_TEMPLATES_LS_KEY, JSON.stringify(templates));
    } catch {
      // Ignore quota error
    }
  }
  try {
    await db.settings.put({
      id: MEAL_TEMPLATES_SETTINGS_KEY,
      templates,
      updatedAt: new Date().toISOString(),
    } as any);
  } catch (err) {
    console.error('Failed to persist meal templates to settings store:', err);
  }
}

// Database Initializer & Seeder
export async function initializeDatabase(): Promise<void> {
  try {
    // Always upsert all default foods so new items are immediately available
    await db.foods.bulkPut(DEFAULT_FOODS);

    // Ensure default meal templates exist
    await getStoredMealTemplates();

    // Ensure profile exists for Vaibhav
    const hasVaibhavProfile = await db.profile.get('vaibhav');
    if (!hasVaibhavProfile) {
      const oldCurrent = await db.profile.get('current');
      if (oldCurrent) {
        await db.profile.put({
          ...oldCurrent,
          name: oldCurrent.name === 'Fitness Member' ? 'Vaibhav' : oldCurrent.name,
          id: 'vaibhav',
        });
      } else {
        await db.profile.put({ ...DEFAULT_VAIBHAV_PROFILE, id: 'vaibhav' });
      }
    }

    // Ensure profile exists for Manav
    const hasManavProfile = await db.profile.get('manav');
    if (!hasManavProfile) {
      await db.profile.put({ ...DEFAULT_MANAV_PROFILE, id: 'manav' });
    }

    // Ensure targets exist for Vaibhav
    const hasVaibhavTargets = await db.targets.get('vaibhav');
    if (!hasVaibhavTargets) {
      const oldTargets = await db.targets.get('current');
      if (oldTargets) {
        await db.targets.put({ ...oldTargets, id: 'vaibhav' });
      } else {
        await db.targets.put({ ...DEFAULT_VAIBHAV_TARGETS, id: 'vaibhav' });
      }
    }

    // Ensure targets exist for Manav
    const hasManavTargets = await db.targets.get('manav');
    if (!hasManavTargets) {
      await db.targets.put({ ...DEFAULT_MANAV_TARGETS, id: 'manav' });
    }

    // Fallback current records
    const hasProfile = await db.profile.get('current');
    if (!hasProfile) {
      await db.profile.put({ ...DEFAULT_USER_PROFILE, id: 'current' });
    }

    const hasTargets = await db.targets.get('current');
    if (!hasTargets) {
      await db.targets.put({ ...DEFAULT_NUTRITION_TARGETS, id: 'current' });
    }

    const hasSettings = await db.settings.get('current');
    if (!hasSettings) {
      await db.settings.put({ ...DEFAULT_APP_SETTINGS, id: 'current' });
    }

    // Migrate any legacy meal logs without userId to 'vaibhav'
    try {
      const unassignedMeals = await db.mealLogs.filter((m) => !m.userId).toArray();
      if (unassignedMeals.length > 0) {
        const migrated = unassignedMeals.map((m) => ({ ...m, userId: 'vaibhav' as const }));
        await db.mealLogs.bulkPut(migrated);
      }
    } catch (migErr) {
      // Ignore migration errors during fresh initialization
    }

    // Seed initial daily metrics if none exist
    try {
      const metricCount = await db.dailyMetrics.count();
      if (metricCount === 0) {
        const today = new Date();
        const initialMetrics: DBDailyMetric[] = [];
        const vaibhavWeights = [
          80.2, 80.0, 80.3, 79.9, 79.7, 79.8, 79.5,
          79.6, 79.3, 79.4, 79.1, 79.0, 79.2, 78.9,
          78.8, 79.0, 78.7, 78.6, 78.8, 78.5, 78.4,
        ];
        const manavWeights = [
          76.5, 76.4, 76.6, 76.2, 76.0, 76.1, 75.8,
          75.9, 75.6, 75.7, 75.4, 75.3, 75.5, 75.2,
          75.1, 75.3, 75.0, 74.9, 75.1, 74.8, 74.7,
        ];

        for (let i = 20; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(d.getDate() - i);
          const dateStr = d.toISOString().split('T')[0];
          const idx = 20 - i;

          // Vaibhav
          initialMetrics.push({
            date: `vaibhav_${dateStr}`,
            userId: 'vaibhav',
            weightKg: vaibhavWeights[idx],
            waistInches: Number((33.5 - idx * 0.05).toFixed(1)),
            steps: 8000 + ((idx * 230) % 3500),
            waterMl: 2500 + ((idx * 150) % 1000),
            waterTargetMl: 3000,
            updatedAt: new Date().toISOString(),
          });
          // Mirror for vaibhav legacy compatibility
          initialMetrics.push({
            date: dateStr,
            userId: 'vaibhav',
            weightKg: vaibhavWeights[idx],
            waistInches: Number((33.5 - idx * 0.05).toFixed(1)),
            steps: 8000 + ((idx * 230) % 3500),
            waterMl: 2500 + ((idx * 150) % 1000),
            waterTargetMl: 3000,
            updatedAt: new Date().toISOString(),
          });

          // Manav
          initialMetrics.push({
            date: `manav_${dateStr}`,
            userId: 'manav',
            weightKg: manavWeights[idx],
            waistInches: Number((32.0 - idx * 0.05).toFixed(1)),
            steps: 8500 + ((idx * 270) % 3500),
            waterMl: 2600 + ((idx * 150) % 900),
            waterTargetMl: 3000,
            updatedAt: new Date().toISOString(),
          });
        }

        await db.dailyMetrics.bulkPut(initialMetrics);
      }
    } catch (metricErr) {
      console.error('Failed to seed initial daily metrics:', metricErr);
    }

    // Clean up temporary auto-injected items so user's manual deletions are respected permanently
    try {
      await db.mealLogs.where('id').startsWith('req_bread_butter_').delete();
      await db.mealLogs.where('id').startsWith('req_orbit_gum_').delete();
      await db.mealLogs.where('id').startsWith('req_untoned_milk_').delete();
    } catch (cleanErr) {
      // Ignore cleanup error if tables are still syncing
    }

    // One-time log of Casaba Melon 1 slice for both users (Vaibhav & Manav)
    try {
      const casabaFlag = await db.settings.get('seed_casaba_melon_v1');
      if (!casabaFlag) {
        const todayDate = getTodayDateString();
        const casabaNutrition = {
          calories: 45,
          protein: 1.8,
          carbs: 10.6,
          fat: 0.2,
          fiber: 1.4,
          sugar: 9.1,
          potassium: 291,
          vitaminC: 34.9,
          sodium: 19.2,
          calcium: 9.6,
          iron: 0.2,
          magnesium: 16,
        };

        await db.mealLogs.bulkPut([
          {
            id: `log_casaba_vaibhav_${Date.now()}`,
            date: todayDate,
            userId: 'vaibhav',
            foodId: 'fruit_casaba_melon_slice',
            foodName: 'Casaba Melon (1 Slice)',
            dietType: 'VEG',
            mealType: 'TIFFIN',
            quantity: 1,
            unit: 'piece',
            grams: 160,
            oilLevel: 'Normal',
            nutrition: casabaNutrition,
            loggedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
          {
            id: `log_casaba_manav_${Date.now() + 1}`,
            date: todayDate,
            userId: 'manav',
            foodId: 'fruit_casaba_melon_slice',
            foodName: 'Casaba Melon (1 Slice)',
            dietType: 'VEG',
            mealType: 'TIFFIN',
            quantity: 1,
            unit: 'piece',
            grams: 160,
            oilLevel: 'Normal',
            nutrition: casabaNutrition,
            loggedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);

        await db.settings.put({ id: 'seed_casaba_melon_v1', onboardingCompleted: true } as any);
      }
    } catch (casabaErr) {
      console.error('Failed to log casaba melon for users:', casabaErr);
    }
  } catch (err) {
    console.error('Failed to initialize database:', err);
  }
}
