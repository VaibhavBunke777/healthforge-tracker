import { describe, it, expect } from 'vitest';
import {
  calculateFoodNutrition,
  calculateGramsForUnit,
  aggregateNutrition,
  calculateDailyScore,
  getProteinDensity,
} from './nutritionMath';
import { calculateMovingAverages, calculateOneRepMax } from './recompInsights';
import { FoodItem, LoggedFoodItem } from '../types/nutrition';
import { ServingCalibration, NutritionTargets } from '../types/goals';

const mockDal: FoodItem = {
  id: 'test_dal',
  name: 'Test Dal Tadka',
  category: 'Dal',
  dietType: 'VEG',
  mealTypes: ['LUNCH', 'DINNER'],
  isHostelMenu: true,
  defaultServing: { amount: 1, unit: 'ladle', grams: 120 },
  servingOptions: [
    { unit: 'ladle', label: '1 ladle (120g)', grams: 120 },
    { unit: 'bowl', label: '1 bowl (180g)', grams: 180 },
    { unit: 'g', label: 'Grams', grams: 1 },
  ],
  per100g: {
    calories: 100,
    protein: 6.0,
    carbs: 14.0,
    fat: 2.0,
    fiber: 3.0,
    calcium: 30,
    iron: 2.0,
  },
  supportsOilAdjustment: true,
  confidence: 'High',
};

const mockCalibration: ServingCalibration = {
  ladleGrams: 140,
  bowlGrams: 200,
  glassMl: 250,
  cupMl: 150,
  rotiGrams: 40,
  parathaGrams: 85,
  riceBowlGrams: 160,
  dalLadleGrams: 140,
  sabziLadleGrams: 110,
};

describe('Critical Nutrition & Recomposition Calculations (Section 72)', () => {
  // Test 1: 100 g -> 200 g scaling
  it('correctly scales nutrition from 100g to 200g (2x)', () => {
    const at100g = calculateFoodNutrition(mockDal, 100, 'g');
    const at200g = calculateFoodNutrition(mockDal, 200, 'g');

    expect(at100g.calories).toBe(100);
    expect(at100g.protein).toBe(6.0);
    expect(at100g.carbs).toBe(14.0);

    expect(at200g.calories).toBe(200);
    expect(at200g.protein).toBe(12.0);
    expect(at200g.carbs).toBe(28.0);
    expect(at200g.fat).toBe(4.0);
    expect(at200g.fiber).toBe(6.0);
  });

  // Test 2: 1 ladle -> configured gram amount
  it('correctly converts 1 ladle to calibrated gram amount', () => {
    const defaultGrams = calculateGramsForUnit(mockDal, 'ladle', 1);
    expect(defaultGrams).toBe(120);

    const calibratedGrams = calculateGramsForUnit(mockDal, 'ladle', 1, mockCalibration);
    expect(calibratedGrams).toBe(140);

    const twoLadlesCalibrated = calculateGramsForUnit(mockDal, 'ladle', 2, mockCalibration);
    expect(twoLadlesCalibrated).toBe(280);
  });

  // Test 3: Calorie calculation & oil adjustments
  it('accurately handles oil adjustment (+6g oil on High = +54 kcal and +6g fat)', () => {
    const normal = calculateFoodNutrition(mockDal, 1, 'ladle', 'Normal');
    const highOil = calculateFoodNutrition(mockDal, 1, 'ladle', 'High');

    expect(highOil.fat).toBeCloseTo(normal.fat + 6, 1);
    expect(highOil.calories).toBe(normal.calories + 54);
  });

  // Test 4: Daily totals aggregation
  it('aggregates multiple logged meals into daily totals correctly', () => {
    const items: LoggedFoodItem[] = [
      {
        id: '1',
        foodId: 'f1',
        foodName: 'Food 1',
        dietType: 'VEG',
        mealType: 'BREAKFAST',
        quantity: 1,
        unit: 'serving',
        grams: 100,
        nutrition: { calories: 250, protein: 15, carbs: 30, fat: 5, fiber: 4 },
        loggedAt: '08:00',
      },
      {
        id: '2',
        foodId: 'f2',
        foodName: 'Food 2',
        dietType: 'VEG',
        mealType: 'LUNCH',
        quantity: 2,
        unit: 'serving',
        grams: 200,
        nutrition: { calories: 450, protein: 25, carbs: 50, fat: 12, fiber: 6 },
        loggedAt: '13:00',
      },
    ];

    const totals = aggregateNutrition(items);
    expect(totals.calories).toBe(700);
    expect(totals.protein).toBe(40);
    expect(totals.carbs).toBe(80);
    expect(totals.fat).toBe(17);
    expect(totals.fiber).toBe(10);
  });

  // Test 5: Weight Moving Averages (7-day MA)
  it('computes 7-day moving average correctly', () => {
    const weightEntries = [
      { date: '2026-09-01', weightKg: 80.0 },
      { date: '2026-09-02', weightKg: 80.2 },
      { date: '2026-09-03', weightKg: 79.8 },
      { date: '2026-09-04', weightKg: 79.6 },
      { date: '2026-09-05', weightKg: 79.4 },
      { date: '2026-09-06', weightKg: 79.2 },
      { date: '2026-09-07', weightKg: 79.0 },
    ];

    const ma = calculateMovingAverages(weightEntries);
    expect(ma.length).toBe(7);
    // 7th day MA should be average of all 7 days: (80 + 80.2 + 79.8 + 79.6 + 79.4 + 79.2 + 79.0) / 7 = 79.6
    expect(ma[6].movingAvg7).toBe(79.6);
  });

  // Test 6: Estimated 1RM (Epley formula)
  it('calculates 1RM using Epley formula accurately', () => {
    // 100 kg for 10 reps -> 100 * (1 + 10/30) = 133.33 -> 133 kg
    const oneRM = calculateOneRepMax(100, 10);
    expect(oneRM).toBe(133);

    // 1 rep -> 100 kg
    expect(calculateOneRepMax(100, 1)).toBe(100);
  });

  // Test 7: Protein density
  it('calculates protein density per 100 kcal correctly', () => {
    // 25g protein in 125 kcal = 20g / 100 kcal
    expect(getProteinDensity(25, 125)).toBe(20);
  });

  // Test 8: Daily Nutrition Score
  it('evaluates daily nutrition score between 0 and 100', () => {
    const targets: NutritionTargets = {
      calories: 2000,
      protein: 140,
      carbs: 220,
      fat: 65,
      fiber: 30,
      waterMl: 3000,
    };

    const consumed = {
      calories: 2000,
      protein: 140,
      carbs: 220,
      fat: 65,
      fiber: 30,
    };

    const score = calculateDailyScore(consumed, targets, 3000, 5);
    expect(score.totalScore).toBeGreaterThanOrEqual(90);
    expect(score.totalScore).toBeLessThanOrEqual(100);
  });
});
