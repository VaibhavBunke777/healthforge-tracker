import { ActivityLevel } from '../types/goals';

export interface DeficitCalculatorInputs {
  age: number;
  sex: 'MALE' | 'FEMALE';
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  bodyFatPct?: number;
  targetWeightKg?: number;
  customRateKgPerWeek?: number; // For 1+ kg/week custom pace
}

export interface DeficitPaceResult {
  rateKgPerWeek: number;
  label: string;
  tagline: string;
  weeklyDeficit: number;
  dailyDeficit: number;
  targetDailyCalories: number;
  lossPctPerWeek: number;
  feasibility: 'RECOMMENDED' | 'MODERATE' | 'AGGRESSIVE' | 'VERY_AGGRESSIVE';
  feasibilityLabel: string;
  badgeColor: string;
  isBelowBMR: boolean;
  isBelowSafeFloor: boolean;
  recommendedMacros: {
    protein: number;
    carbs: number;
    fat: number;
  };
  strategy: {
    foodReductionKcal: number;
    activityExpenditureKcal: number;
    suggestedExtraSteps: number;
  };
  timeline?: {
    weeksNeeded: number;
    projectedDateStr: string;
  };
}

export interface DeficitCalculationSummary {
  bmr: number;
  tdee: number;
  bmi: number;
  bmiCategory: string;
  paces: {
    p04: DeficitPaceResult;
    p05: DeficitPaceResult;
    p06: DeficitPaceResult;
    p08: DeficitPaceResult;
    p10: DeficitPaceResult;
    custom1Plus: DeficitPaceResult;
  };
}

/**
 * Multiplier for physical activity level.
 */
export function getActivityMultiplier(level: ActivityLevel): number {
  switch (level) {
    case 'SEDENTARY':
      return 1.2;
    case 'LIGHT':
      return 1.375;
    case 'MODERATE':
      return 1.55;
    case 'VERY_ACTIVE':
      return 1.725;
    case 'EXTRA_ACTIVE':
      return 1.9;
    default:
      return 1.55;
  }
}

/**
 * Calculates Basal Metabolic Rate (BMR) using Mifflin-St Jeor Equation.
 * If body fat % is provided, Katch-McArdle can also be factored in.
 */
export function calculateBMR(params: {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: 'MALE' | 'FEMALE';
  bodyFatPct?: number;
}): number {
  const { weightKg, heightCm, age, sex, bodyFatPct } = params;

  if (weightKg <= 0 || heightCm <= 0 || age <= 0) return 0;

  // If body fat % is provided and valid, Katch-McArdle formula gives superior lean-mass estimate
  if (bodyFatPct !== undefined && bodyFatPct > 3 && bodyFatPct < 60) {
    const lbmKg = weightKg * (1 - bodyFatPct / 100);
    return Math.round(370 + 21.6 * lbmKg);
  }

  // Mifflin-St Jeor Formula (Gold standard)
  // Men: (10 × weight in kg) + (6.25 × height in cm) - (5 × age in years) + 5
  // Women: (10 × weight in kg) + (6.25 × height in cm) - (5 × age in years) - 161
  const s = sex === 'MALE' ? 5 : -161;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + s;
  return Math.round(Math.max(800, bmr));
}

/**
 * Calculates Total Daily Energy Expenditure (TDEE) / Maintenance Calories.
 */
export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  const mult = getActivityMultiplier(activityLevel);
  return Math.round(bmr * mult);
}

/**
 * Categorizes BMI value.
 */
export function getBMICategory(bmi: number): string {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal Weight';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}

/**
 * Computes comprehensive calorie deficit calculations for all target loss paces:
 * 0.4 kg/wk, 0.6 kg/wk, 0.8 kg/wk, 1.0 kg/wk, and 1+ kg/wk custom.
 */
export function calculateAllDeficits(inputs: DeficitCalculatorInputs): DeficitCalculationSummary {
  const {
    weightKg,
    heightCm,
    age,
    sex,
    activityLevel,
    bodyFatPct,
    targetWeightKg,
    customRateKgPerWeek = 1.2,
  } = inputs;

  const bmr = calculateBMR({ weightKg, heightCm, age, sex, bodyFatPct });
  const tdee = calculateTDEE(bmr, activityLevel);

  const heightM = heightCm / 100;
  const bmi = heightM > 0 ? Number((weightKg / (heightM * heightM)).toFixed(1)) : 22;
  const bmiCategory = getBMICategory(bmi);

  // Safe calorie floor: 1500 for men, 1200 for women
  const safeFloor = sex === 'MALE' ? 1500 : 1200;

  const kgToLose = targetWeightKg && targetWeightKg < weightKg ? weightKg - targetWeightKg : undefined;

  const generatePaceResult = (
    rate: number,
    label: string,
    tagline: string,
    feasibility: 'RECOMMENDED' | 'MODERATE' | 'AGGRESSIVE' | 'VERY_AGGRESSIVE',
    feasibilityLabel: string,
    badgeColor: string
  ): DeficitPaceResult => {
    // 1 kg of fat = ~7,700 kcal. Weekly deficit = rate * 7700. Daily deficit = rate * 1100.
    const weeklyDeficit = Math.round(rate * 7700);
    const dailyDeficit = Math.round(weeklyDeficit / 7);
    const targetDailyCalories = Math.max(800, tdee - dailyDeficit);
    const lossPctPerWeek = weightKg > 0 ? Number(((rate / weightKg) * 100).toFixed(2)) : 0;

    const isBelowBMR = targetDailyCalories < bmr;
    const isBelowSafeFloor = targetDailyCalories < safeFloor;

    // Macro targets for fat loss (High protein to spare muscle tissue)
    // Protein: 2.0g/kg (or 2.2g/kg in heavy deficits)
    const proteinMultiplier = rate >= 1.0 ? 2.2 : 2.0;
    const proteinGrams = Math.round(weightKg * proteinMultiplier);
    const proteinKcal = proteinGrams * 4;

    // Fat: 0.75g/kg or minimum 20% of target calories
    const minFatKcal = targetDailyCalories * 0.22;
    const fatGrams = Math.round(Math.max(weightKg * 0.7, minFatKcal / 9));
    const fatKcal = fatGrams * 9;

    // Carbs: Remaining calories
    const remainingKcalForCarbs = Math.max(0, targetDailyCalories - proteinKcal - fatKcal);
    const carbsGrams = Math.round(remainingKcalForCarbs / 4);

    // Deficit strategy (Split between diet reduction & daily steps/activity)
    // 70% food, 30% activity
    const foodReductionKcal = Math.round(dailyDeficit * 0.7);
    const activityExpenditureKcal = dailyDeficit - foodReductionKcal;
    // ~35 kcal burned per 1,000 steps
    const suggestedExtraSteps = Math.round((activityExpenditureKcal / 35) * 100) * 10;

    // Timeline calculation
    let timeline: { weeksNeeded: number; projectedDateStr: string } | undefined;
    if (kgToLose && kgToLose > 0) {
      const weeks = Number((kgToLose / rate).toFixed(1));
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + Math.round(weeks * 7));
      const dateStr = targetDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      timeline = {
        weeksNeeded: weeks,
        projectedDateStr: dateStr,
      };
    }

    return {
      rateKgPerWeek: rate,
      label,
      tagline,
      weeklyDeficit,
      dailyDeficit,
      targetDailyCalories,
      lossPctPerWeek,
      feasibility,
      feasibilityLabel,
      badgeColor,
      isBelowBMR,
      isBelowSafeFloor,
      recommendedMacros: {
        protein: proteinGrams,
        carbs: carbsGrams,
        fat: fatGrams,
      },
      strategy: {
        foodReductionKcal,
        activityExpenditureKcal,
        suggestedExtraSteps,
      },
      timeline,
    };
  };

  const p04 = generatePaceResult(
    0.4,
    '0.4 kg / week',
    'Gentle & Muscle-Preserving',
    'RECOMMENDED',
    'Most Sustainable',
    'emerald'
  );

  const p05 = generatePaceResult(
    0.5,
    '0.5 kg / week',
    'Classic Sustainable Pace',
    'RECOMMENDED',
    'Proven Standard',
    'cyan'
  );

  const p06 = generatePaceResult(
    0.6,
    '0.6 kg / week',
    'Optimal Sweet Spot',
    'RECOMMENDED',
    'Gold Standard Pace',
    'blue'
  );

  const p08 = generatePaceResult(
    0.8,
    '0.8 kg / week',
    'Moderate & Steady',
    'MODERATE',
    'Faster Results',
    'amber'
  );

  const p10 = generatePaceResult(
    1.0,
    '1.0 kg / week',
    'Aggressive Fat Loss',
    'AGGRESSIVE',
    'High Discipline Required',
    'orange'
  );

  const validCustomRate = Math.max(1.0, Math.min(2.5, Number(customRateKgPerWeek.toFixed(1))));
  const custom1Plus = generatePaceResult(
    validCustomRate,
    `${validCustomRate} kg / week`,
    'Very Aggressive / Maximum Deficit',
    'VERY_AGGRESSIVE',
    'Extreme Deficit',
    'rose'
  );

  return {
    bmr,
    tdee,
    bmi,
    bmiCategory,
    paces: {
      p04,
      p05,
      p06,
      p08,
      p10,
      custom1Plus,
    },
  };
}
