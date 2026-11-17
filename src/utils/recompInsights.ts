import { FoodItem } from '../types/nutrition';
import { NutritionTargets } from '../types/goals';
import { DBDailyMetric } from '../database/db';

export interface RecompTrendAnalysis {
  weightTrend: 'DECREASING' | 'INCREASING' | 'STABLE' | 'INSUFFICIENT_DATA';
  avgCalories: number;
  avgProtein: number;
  avgWeightChange: number;
  sevenDayAvgWeight: number | null;
  observation: string;
  recommendations: string[];
}

/**
 * Calculates 7-day moving average for weight entries.
 */
export function calculateMovingAverages(
  metrics: { date: string; weightKg?: number }[]
): { date: string; weight?: number; movingAvg7?: number; movingAvg30?: number }[] {
  const sorted = [...metrics].sort((a, b) => a.date.localeCompare(b.date));

  return sorted.map((item, index) => {
    // 7-day window
    const window7 = sorted
      .slice(Math.max(0, index - 6), index + 1)
      .filter((m) => m.weightKg !== undefined && m.weightKg > 0);

    const avg7 =
      window7.length > 0
        ? Number((window7.reduce((sum, m) => sum + (m.weightKg || 0), 0) / window7.length).toFixed(2))
        : undefined;

    // 30-day window
    const window30 = sorted
      .slice(Math.max(0, index - 29), index + 1)
      .filter((m) => m.weightKg !== undefined && m.weightKg > 0);

    const avg30 =
      window30.length > 0
        ? Number((window30.reduce((sum, m) => sum + (m.weightKg || 0), 0) / window30.length).toFixed(2))
        : undefined;

    return {
      date: item.date,
      weight: item.weightKg,
      movingAvg7: avg7,
      movingAvg30: avg30,
    };
  });
}

/**
 * Science-based body recomposition interpretation engine.
 * Never claims exact muscle mass gained, instead analyzes trends objectively.
 */
export function analyzeRecompTrend(
  metrics: DBDailyMetric[],
  dailyCalories: number[],
  dailyProteins: number[],
  targets: NutritionTargets
): RecompTrendAnalysis {
  const weightsWithDates = metrics
    .filter((m) => m.weightKg && m.weightKg > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (weightsWithDates.length < 3) {
    return {
      weightTrend: 'INSUFFICIENT_DATA',
      avgCalories: Math.round(dailyCalories.reduce((a, b) => a + b, 0) / (dailyCalories.length || 1)),
      avgProtein: Math.round(dailyProteins.reduce((a, b) => a + b, 0) / (dailyProteins.length || 1)),
      avgWeightChange: 0,
      sevenDayAvgWeight: weightsWithDates.length > 0 ? weightsWithDates[weightsWithDates.length - 1].weightKg! : null,
      observation: 'Log at least 3-5 days of body weight to identify statistically meaningful moving average trends.',
      recommendations: [
        'Weigh yourself first thing in the morning after waking up for consistent comparisons.',
        'Use the 7-day moving average rather than daily scale fluctuations.',
      ],
    };
  }

  const latestWeight = weightsWithDates[weightsWithDates.length - 1].weightKg!;
  const firstWeight = weightsWithDates[0].weightKg!;
  const weightDiff = Number((latestWeight - firstWeight).toFixed(2));

  // Recent 7-day average
  const recent7 = weightsWithDates.slice(-7);
  const sevenDayAvg = Number(
    (recent7.reduce((sum, m) => sum + m.weightKg!, 0) / recent7.length).toFixed(2)
  );

  const avgCalories = Math.round(dailyCalories.reduce((a, b) => a + b, 0) / (dailyCalories.length || 1));
  const avgProtein = Math.round(dailyProteins.reduce((a, b) => a + b, 0) / (dailyProteins.length || 1));

  let trend: 'DECREASING' | 'INCREASING' | 'STABLE' = 'STABLE';
  if (weightDiff < -0.4) trend = 'DECREASING';
  else if (weightDiff > 0.4) trend = 'INCREASING';

  const isProteinAdequate = avgProtein >= targets.protein * 0.85;

  let observation = '';
  const recommendations: string[] = [];

  if (trend === 'DECREASING') {
    if (isProteinAdequate) {
      observation = `Your average weight is trending downward (-${Math.abs(weightDiff)} kg) while maintaining strong protein intake (${avgProtein}g avg). This is broadly consistent with an effective fat-loss or body recomposition phase.`;
      recommendations.push('Maintain training intensity to preserve lean muscle tissue while in a mild deficit.');
      recommendations.push("Ensure you're sleeping adequately to support hormonal recovery.");
    } else {
      observation = `Your weight is decreasing (-${Math.abs(weightDiff)} kg), but your average protein intake (${avgProtein}g) is below your target (${targets.protein}g).`;
      recommendations.push('Prioritize high-protein hostel options (eggs, paneer, sprouts, dal) to minimize muscle catabolism.');
    }
  } else if (trend === 'INCREASING') {
    if (isProteinAdequate) {
      observation = `Your weight is trending upward (+${weightDiff} kg) with high protein intake. If coupled with progressive strength in training, this supports lean tissue accrual.`;
      recommendations.push('Monitor waist measurements to distinguish between lean gain and excess calorie spillover.');
    } else {
      observation = `Your weight is trending upward (+${weightDiff} kg) while exceeding your calorie target on multiple days.`;
      recommendations.push('Check portions of fried hostel sides (bhature, samosa, puris) and sugary beverages.');
    }
  } else {
    observation = `Your average weight has been relatively stable (around ${sevenDayAvg} kg). With adequate protein (${avgProtein}g) and progressive overload, this is the prime environment for body recomposition (building muscle while shedding fat).`;
    recommendations.push('Continue tracking strength progression on key compound lifts.');
    recommendations.push('Consistency in weekly logging is your best metric of truth.');
  }

  return {
    weightTrend: trend,
    avgCalories,
    avgProtein,
    avgWeightChange: weightDiff,
    sevenDayAvgWeight: sevenDayAvg,
    observation,
    recommendations,
  };
}

/**
 * Calculates Estimated 1 Rep Max (1RM) using Epley formula.
 */
export function calculateOneRepMax(weightKg: number, reps: number): number {
  if (reps === 1) return weightKg;
  if (reps <= 0 || weightKg <= 0) return 0;
  // Epley formula: 1RM = Weight * (1 + Reps / 30)
  return Math.round(weightKg * (1 + reps / 30));
}

/**
 * Suggests foods to hit remaining targets.
 */
export function getSmartFoodSuggestions(
  foods: FoodItem[],
  remainingCalories: number,
  remainingProtein: number,
  dietFilter: 'ALL' | 'VEG' | 'EGG' | 'NON-VEG' = 'ALL'
): { food: FoodItem; score: number; reason: string; servingDescription: string }[] {
  const filtered = foods.filter((f) => {
    if (dietFilter === 'VEG' && f.dietType !== 'VEG') return false;
    if (dietFilter === 'EGG' && f.dietType === 'NON-VEG') return false;
    return true;
  });

  const suggestions = filtered.map((food) => {
    const servingGrams = food.defaultServing.grams;
    const calories = (food.per100g.calories * servingGrams) / 100;
    const protein = (food.per100g.protein * servingGrams) / 100;

    // High score for foods that provide needed protein without blowing the calorie budget
    let score = 0;
    const proteinPer100Kcal = calories > 0 ? (protein / calories) * 100 : 0;

    if (remainingProtein > 0) {
      score += protein * 4; // Reward protein content
      score += proteinPer100Kcal * 2; // Reward protein density
    }

    if (remainingCalories > 0 && calories <= remainingCalories) {
      score += 20; // Within budget
    } else if (calories > remainingCalories + 150) {
      score -= 30; // Exceeds budget
    }

    let reason = `${Math.round(protein)}g protein, ${Math.round(calories)} kcal per serving`;
    if (proteinPer100Kcal >= 10) {
      reason += ' • Excellent protein density';
    }

    const servingDesc = `${food.defaultServing.amount} ${food.defaultServing.unit} (~${servingGrams}g)`;

    return {
      food,
      score,
      reason,
      servingDescription: servingDesc,
    };
  });

  return suggestions.sort((a, b) => b.score - a.score).slice(0, 8);
}
