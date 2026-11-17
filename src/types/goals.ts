export type GoalType = 'FAT_LOSS' | 'MUSCLE_GAIN' | 'RECOMPOSITION' | 'MAINTENANCE' | 'CUSTOM';

export type ActivityLevel = 'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'VERY_ACTIVE' | 'EXTRA_ACTIVE';

export type ActiveUserId = 'vaibhav' | 'manav';

export interface UserAccount {
  id: ActiveUserId;
  name: string;
  displayName: string;
  avatarBg: string;
  color: string;
  tagline: string;
}

export const USERS: UserAccount[] = [
  {
    id: 'vaibhav',
    name: 'Vaibhav',
    displayName: 'Vaibhav',
    avatarBg: 'bg-blue-600',
    color: 'blue',
    tagline: 'Recomposition & Muscle',
  },
  {
    id: 'manav',
    name: 'Manav',
    displayName: 'Manav',
    avatarBg: 'bg-emerald-600',
    color: 'emerald',
    tagline: 'Fat Loss & Fitness',
  },
];

export interface UserProfile {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  sex: 'MALE' | 'FEMALE';
  activityLevel: ActivityLevel;
  trainingDaysPerWeek: number;
  dailyStepTarget: number;
  goalType: GoalType;
  targetWeightKg?: number;
  bodyFatPct?: number;
  waistInches?: number;
}

export interface NutritionTargets {
  calories: number; // kcal
  protein: number;  // g
  carbs: number;    // g
  fat: number;      // g
  fiber: number;    // g
  waterMl: number;  // ml
}

export interface ServingCalibration {
  ladleGrams: number;      // Default: 120g
  bowlGrams: number;       // Default: 180g
  glassMl: number;         // Default: 250ml
  cupMl: number;           // Default: 150ml
  rotiGrams: number;       // Default: 35g
  parathaGrams: number;    // Default: 80g
  riceBowlGrams: number;   // Default: 150g
  dalLadleGrams: number;   // Default: 120g
  sabziLadleGrams: number; // Default: 100g
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  servingCalibration: ServingCalibration;
  quickAddFoods: string[]; // food ids
  favoriteFoods: string[]; // food ids
  recentFoods: string[];   // food ids
  onboardingCompleted: boolean;
  cleanEatingMode?: boolean; // Avoid oily, maida, and sweet foods for health
}
