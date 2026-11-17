import { FoodItem, MacroNutrients, MicroNutrients, LoggedFoodItem, ServingUnit } from '../types/nutrition';
import { ServingCalibration, NutritionTargets } from '../types/goals';

export const STANDARD_RDAS: Record<string, { label: string; unit: string; rda: number }> = {
  calcium: { label: 'Calcium', unit: 'mg', rda: 1000 },
  iron: { label: 'Iron', unit: 'mg', rda: 17 },
  magnesium: { label: 'Magnesium', unit: 'mg', rda: 350 },
  potassium: { label: 'Potassium', unit: 'mg', rda: 3500 },
  sodium: { label: 'Sodium', unit: 'mg', rda: 2000 },
  zinc: { label: 'Zinc', unit: 'mg', rda: 12 },
  phosphorus: { label: 'Phosphorus', unit: 'mg', rda: 700 },
  vitaminA: { label: 'Vitamin A', unit: 'µg', rda: 900 },
  vitaminC: { label: 'Vitamin C', unit: 'mg', rda: 80 },
  vitaminD: { label: 'Vitamin D', unit: 'µg', rda: 15 },
  vitaminB12: { label: 'Vitamin B12', unit: 'µg', rda: 2.5 },
  folate: { label: 'Folate (B9)', unit: 'µg', rda: 300 },
};

/**
 * Calculates grams for a given food item and unit, incorporating user serving calibration.
 */
export function calculateGramsForUnit(
  food: FoodItem,
  unit: ServingUnit,
  quantity: number,
  calibration?: ServingCalibration
): number {
  if (unit === 'g' || unit === 'ml') {
    return quantity;
  }
  if (unit === 'kg' || unit === 'l') {
    return quantity * 1000;
  }

  // Check if user has calibrated this specific unit
  if (calibration) {
    if (unit === 'ladle') {
      if (food.category === 'Dal') return quantity * calibration.dalLadleGrams;
      if (food.category === 'Sabzi') return quantity * calibration.sabziLadleGrams;
      return quantity * calibration.ladleGrams;
    }
    if (unit === 'bowl') {
      if (food.category === 'Rice') return quantity * calibration.riceBowlGrams;
      return quantity * calibration.bowlGrams;
    }
    if (unit === 'glass') return quantity * calibration.glassMl;
    if (unit === 'cup') return quantity * calibration.cupMl;
    if (unit === 'roti') return quantity * calibration.rotiGrams;
    if (unit === 'paratha') return quantity * calibration.parathaGrams;
  }

  // Check food's predefined serving options
  const option = food.servingOptions?.find((o) => o.unit === unit);
  if (option) {
    return quantity * option.grams;
  }

  // Default fallback to defaultServing
  return quantity * (food.defaultServing?.grams || 100);
}

/**
 * Calculates scaled nutrition for food based on quantity, unit, and oil level.
 */
export function calculateFoodNutrition(
  food: FoodItem,
  quantity: number,
  unit: ServingUnit,
  oilLevel: 'Low' | 'Normal' | 'High' = 'Normal',
  customOilGrams?: number,
  calibration?: ServingCalibration
): MacroNutrients & MicroNutrients {
  const grams = calculateGramsForUnit(food, unit, quantity, calibration);
  const ratio = grams / 100;

  // Base per 100g values
  const per100 = { ...food.per100g, ...(food.customizedPer100g || {}) };

  let calories = Math.round(per100.calories * ratio);
  let protein = Number((per100.protein * ratio).toFixed(1));
  let carbs = Number((per100.carbs * ratio).toFixed(1));
  let fat = Number((per100.fat * ratio).toFixed(1));
  let fiber = Number(((per100.fiber || 0) * ratio).toFixed(1));
  let sugar = per100.sugar ? Number((per100.sugar * ratio).toFixed(1)) : undefined;
  let saturatedFat = per100.saturatedFat ? Number((per100.saturatedFat * ratio).toFixed(1)) : undefined;

  // Oil Adjustment logic (1g oil = 9 kcal, 1g fat)
  let oilOffsetGrams = 0;
  if (customOilGrams !== undefined) {
    oilOffsetGrams = customOilGrams;
  } else if (food.supportsOilAdjustment) {
    if (oilLevel === 'Low') oilOffsetGrams = -4 * quantity;
    if (oilLevel === 'High') oilOffsetGrams = 6 * quantity;
  }

  if (oilOffsetGrams !== 0) {
    fat = Math.max(0, Number((fat + oilOffsetGrams).toFixed(1)));
    calories = Math.max(0, Math.round(calories + oilOffsetGrams * 9));
  }

  // Scale micros
  const result: MacroNutrients & MicroNutrients = {
    calories,
    protein,
    carbs,
    fat,
    fiber,
    sugar,
    saturatedFat,
    calcium: per100.calcium ? Math.round(per100.calcium * ratio) : undefined,
    iron: per100.iron ? Number((per100.iron * ratio).toFixed(1)) : undefined,
    magnesium: per100.magnesium ? Math.round(per100.magnesium * ratio) : undefined,
    phosphorus: per100.phosphorus ? Math.round(per100.phosphorus * ratio) : undefined,
    potassium: per100.potassium ? Math.round(per100.potassium * ratio) : undefined,
    sodium: per100.sodium ? Math.round(per100.sodium * ratio) : undefined,
    zinc: per100.zinc ? Number((per100.zinc * ratio).toFixed(1)) : undefined,
    copper: per100.copper ? Number((per100.copper * ratio).toFixed(2)) : undefined,
    manganese: per100.manganese ? Number((per100.manganese * ratio).toFixed(2)) : undefined,
    selenium: per100.selenium ? Number((per100.selenium * ratio).toFixed(1)) : undefined,
    vitaminA: per100.vitaminA ? Math.round(per100.vitaminA * ratio) : undefined,
    vitaminC: per100.vitaminC ? Number((per100.vitaminC * ratio).toFixed(1)) : undefined,
    vitaminD: per100.vitaminD ? Number((per100.vitaminD * ratio).toFixed(1)) : undefined,
    vitaminE: per100.vitaminE ? Number((per100.vitaminE * ratio).toFixed(1)) : undefined,
    vitaminK: per100.vitaminK ? Number((per100.vitaminK * ratio).toFixed(1)) : undefined,
    vitaminB1: per100.vitaminB1 ? Number((per100.vitaminB1 * ratio).toFixed(2)) : undefined,
    vitaminB2: per100.vitaminB2 ? Number((per100.vitaminB2 * ratio).toFixed(2)) : undefined,
    vitaminB3: per100.vitaminB3 ? Number((per100.vitaminB3 * ratio).toFixed(1)) : undefined,
    vitaminB5: per100.vitaminB5 ? Number((per100.vitaminB5 * ratio).toFixed(1)) : undefined,
    vitaminB6: per100.vitaminB6 ? Number((per100.vitaminB6 * ratio).toFixed(2)) : undefined,
    folate: per100.folate ? Math.round(per100.folate * ratio) : undefined,
    vitaminB12: per100.vitaminB12 ? Number((per100.vitaminB12 * ratio).toFixed(2)) : undefined,
    cholesterol: per100.cholesterol ? Math.round(per100.cholesterol * ratio) : undefined,
  };

  return result;
}

/**
 * Aggregates a list of LoggedFoodItem into total macros and micros.
 */
export function aggregateNutrition(items: LoggedFoodItem[]): MacroNutrients & MicroNutrients {
  const totals: MacroNutrients & MicroNutrients = {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
    sugar: 0,
    saturatedFat: 0,
    calcium: 0,
    iron: 0,
    magnesium: 0,
    phosphorus: 0,
    potassium: 0,
    sodium: 0,
    zinc: 0,
    vitaminA: 0,
    vitaminC: 0,
    vitaminD: 0,
    vitaminB12: 0,
    folate: 0,
  };

  for (const item of items) {
    const n = item.nutrition;
    totals.calories += n.calories || 0;
    totals.protein += n.protein || 0;
    totals.carbs += n.carbs || 0;
    totals.fat += n.fat || 0;
    totals.fiber += n.fiber || 0;
    totals.sugar = (totals.sugar || 0) + (n.sugar || 0);
    totals.saturatedFat = (totals.saturatedFat || 0) + (n.saturatedFat || 0);

    totals.calcium = (totals.calcium || 0) + (n.calcium || 0);
    totals.iron = (totals.iron || 0) + (n.iron || 0);
    totals.magnesium = (totals.magnesium || 0) + (n.magnesium || 0);
    totals.phosphorus = (totals.phosphorus || 0) + (n.phosphorus || 0);
    totals.potassium = (totals.potassium || 0) + (n.potassium || 0);
    totals.sodium = (totals.sodium || 0) + (n.sodium || 0);
    totals.zinc = (totals.zinc || 0) + (n.zinc || 0);
    totals.vitaminA = (totals.vitaminA || 0) + (n.vitaminA || 0);
    totals.vitaminC = (totals.vitaminC || 0) + (n.vitaminC || 0);
    totals.vitaminD = (totals.vitaminD || 0) + (n.vitaminD || 0);
    totals.vitaminB12 = (totals.vitaminB12 || 0) + (n.vitaminB12 || 0);
    totals.folate = (totals.folate || 0) + (n.folate || 0);
  }

  return {
    calories: Math.round(totals.calories),
    protein: Number(totals.protein.toFixed(1)),
    carbs: Number(totals.carbs.toFixed(1)),
    fat: Number(totals.fat.toFixed(1)),
    fiber: Number(totals.fiber.toFixed(1)),
    sugar: totals.sugar ? Number(totals.sugar.toFixed(1)) : 0,
    saturatedFat: totals.saturatedFat ? Number(totals.saturatedFat.toFixed(1)) : 0,
    calcium: Math.round(totals.calcium || 0),
    iron: Number((totals.iron || 0).toFixed(1)),
    magnesium: Math.round(totals.magnesium || 0),
    phosphorus: Math.round(totals.phosphorus || 0),
    potassium: Math.round(totals.potassium || 0),
    sodium: Math.round(totals.sodium || 0),
    zinc: Number((totals.zinc || 0).toFixed(1)),
    vitaminA: Math.round(totals.vitaminA || 0),
    vitaminC: Number((totals.vitaminC || 0).toFixed(1)),
    vitaminD: Number((totals.vitaminD || 0).toFixed(1)),
    vitaminB12: Number((totals.vitaminB12 || 0).toFixed(2)),
    folate: Math.round(totals.folate || 0),
  };
}

/**
 * Calculates Daily Nutrition Score (0 - 100) based on Section 13 requirements.
 * Scores adherence, protein, fiber, hydration, and variety.
 */
export function calculateDailyScore(
  consumed: MacroNutrients & MicroNutrients,
  targets: NutritionTargets,
  waterMl: number,
  uniqueCategoriesCount: number
): {
  totalScore: number;
  breakdown: {
    calorieAdherence: number; // max 25
    proteinAdherence: number; // max 30
    fiberAdherence: number;   // max 15
    waterAdherence: number;   // max 15
    varietyScore: number;     // max 15
  };
} {
  if (consumed.calories === 0) {
    return {
      totalScore: 0,
      breakdown: {
        calorieAdherence: 0,
        proteinAdherence: 0,
        fiberAdherence: 0,
        waterAdherence: 0,
        varietyScore: 0,
      },
    };
  }

  // 1. Calorie adherence (within ±10% gives 25 pts)
  const calRatio = targets.calories > 0 ? consumed.calories / targets.calories : 1;
  const calDiff = Math.abs(1 - calRatio);
  const calorieScore = Math.max(0, Math.round(25 * (1 - Math.min(1, calDiff / 0.3))));

  // 2. Protein adherence (hitting 100% gives 30 pts)
  const proteinRatio = targets.protein > 0 ? consumed.protein / targets.protein : 1;
  const proteinScore = Math.round(Math.min(30, proteinRatio * 30));

  // 3. Fiber adherence (target ~30g gives 15 pts)
  const fiberTarget = targets.fiber || 30;
  const fiberRatio = consumed.fiber / fiberTarget;
  const fiberScore = Math.round(Math.min(15, fiberRatio * 15));

  // 4. Water adherence (hitting water target gives 15 pts)
  const waterTarget = targets.waterMl || 3000;
  const waterRatio = waterMl / waterTarget;
  const waterScore = Math.round(Math.min(15, waterRatio * 15));

  // 5. Variety score (number of distinct food groups, max 15)
  const varietyScore = Math.min(15, uniqueCategoriesCount * 3);

  const totalScore = Math.min(100, calorieScore + proteinScore + fiberScore + waterScore + varietyScore);

  return {
    totalScore,
    breakdown: {
      calorieAdherence: calorieScore,
      proteinAdherence: proteinScore,
      fiberAdherence: fiberScore,
      waterAdherence: waterScore,
      varietyScore,
    },
  };
}

/**
 * Calculates protein density (grams protein per 100 kcal).
 */
export function getProteinDensity(proteinGrams: number, calories: number): number {
  if (calories <= 0) return 0;
  return Number(((proteinGrams / calories) * 100).toFixed(1));
}

/**
 * Calculates fiber density (grams fiber per 100 kcal).
 */
export function getFiberDensity(fiberGrams: number, calories: number): number {
  if (calories <= 0) return 0;
  return Number(((fiberGrams / calories) * 100).toFixed(1));
}
