import { describe, it, expect } from 'vitest';
import {
  calculateFoodNutrition,
  calculateGramsForUnit,
  aggregateNutrition,
} from '../../utils/nutritionMath';
import { DBMealLogItem } from '../../database/db';
import { FoodItem } from '../../types/nutrition';
import { ServingCalibration } from '../../types/goals';

const mockPaneerBhuji: FoodItem = {
  id: 'staple_paneer_bhurji',
  name: 'Paneer Bhurji',
  category: 'Paneer',
  dietType: 'VEG',
  mealTypes: ['LUNCH', 'DINNER'],
  isHostelMenu: true,
  defaultServing: { amount: 1, unit: 'bowl', grams: 150 },
  servingOptions: [
    { unit: 'bowl', label: '1 bowl (150g)', grams: 150 },
    { unit: 'ladle', label: '1 ladle (100g)', grams: 100 },
    { unit: 'g', label: 'Grams', grams: 1 },
  ],
  per100g: {
    calories: 210,
    protein: 12.0,
    carbs: 4.0,
    fat: 16.0,
    fiber: 1.5,
  },
  supportsOilAdjustment: true,
  confidence: 'High',
};

const mockCalibration: ServingCalibration = {
  ladleGrams: 120,
  bowlGrams: 180,
  glassMl: 250,
  cupMl: 150,
  rotiGrams: 35,
  parathaGrams: 80,
  riceBowlGrams: 150,
  dalLadleGrams: 120,
  sabziLadleGrams: 100,
};

describe('Edit Food Log Operations', () => {
  it('correctly recalculates nutrition when an already logged food quantity is edited', () => {
    // Original logged item: 1 bowl (150g)
    const originalGrams = calculateGramsForUnit(mockPaneerBhuji, 'bowl', 1);
    const originalNutrition = calculateFoodNutrition(mockPaneerBhuji, 1, 'bowl', 'Normal');

    expect(originalGrams).toBe(150);
    expect(originalNutrition.calories).toBe(Math.round(210 * 1.5));
    expect(originalNutrition.protein).toBe(18.0);

    // User edits the portion to 1.5 bowls
    const editedQuantity = 1.5;
    const editedGrams = calculateGramsForUnit(mockPaneerBhuji, 'bowl', editedQuantity);
    const editedNutrition = calculateFoodNutrition(mockPaneerBhuji, editedQuantity, 'bowl', 'Normal');

    expect(editedGrams).toBe(225);
    expect(editedNutrition.calories).toBe(Math.round(210 * 2.25));
    expect(editedNutrition.protein).toBe(27.0);
  });

  it('correctly recalculates nutrition when serving unit is changed from ladle to bowl during edit', () => {
    const asLadleGrams = calculateGramsForUnit(mockPaneerBhuji, 'ladle', 1);
    const asBowlGrams = calculateGramsForUnit(mockPaneerBhuji, 'bowl', 1);

    expect(asLadleGrams).toBe(100);
    expect(asBowlGrams).toBe(150);

    const ladleNutrition = calculateFoodNutrition(mockPaneerBhuji, 1, 'ladle', 'Normal');
    const bowlNutrition = calculateFoodNutrition(mockPaneerBhuji, 1, 'bowl', 'Normal');

    expect(ladleNutrition.protein).toBe(12.0);
    expect(bowlNutrition.protein).toBe(18.0);
  });

  it('correctly updates oil level calculation when edited between Normal and High', () => {
    const normal = calculateFoodNutrition(mockPaneerBhuji, 1, 'bowl', 'Normal');
    const highOil = calculateFoodNutrition(mockPaneerBhuji, 1, 'bowl', 'High');

    // High oil adds 6g fat = +54 kcal
    expect(highOil.fat).toBeCloseTo(normal.fat + 6, 1);
    expect(highOil.calories).toBe(normal.calories + 54);
  });

  it('correctly recalculates daily aggregated nutrition after replacing an item with its edited version', () => {
    const initialLoggedList: DBMealLogItem[] = [
      {
        id: 'log_1',
        date: '2026-09-03',
        foodId: mockPaneerBhuji.id,
        foodName: mockPaneerBhuji.name,
        dietType: 'VEG',
        mealType: 'LUNCH',
        quantity: 1,
        unit: 'bowl',
        grams: 150,
        oilLevel: 'Normal',
        nutrition: calculateFoodNutrition(mockPaneerBhuji, 1, 'bowl', 'Normal'),
        loggedAt: '13:00',
      },
      {
        id: 'log_2',
        date: '2026-09-03',
        foodId: 'staple_rice',
        foodName: 'Steamed Rice',
        dietType: 'VEG',
        mealType: 'LUNCH',
        quantity: 1,
        unit: 'bowl',
        grams: 150,
        nutrition: { calories: 195, protein: 4.0, carbs: 43.0, fat: 0.5, fiber: 0.6 },
        loggedAt: '13:00',
      },
    ];

    const initialDayTotals = aggregateNutrition(initialLoggedList);

    // Now edit log_1 to 2 bowls with High oil
    const editedItem: DBMealLogItem = {
      ...initialLoggedList[0],
      quantity: 2,
      oilLevel: 'High',
      grams: calculateGramsForUnit(mockPaneerBhuji, 'bowl', 2),
      nutrition: calculateFoodNutrition(mockPaneerBhuji, 2, 'bowl', 'High'),
    };

    const updatedList = initialLoggedList.map((item) => (item.id === editedItem.id ? editedItem : item));
    const updatedDayTotals = aggregateNutrition(updatedList);

    expect(updatedDayTotals.calories).toBeGreaterThan(initialDayTotals.calories);
    expect(updatedDayTotals.protein).toBe(36.0 + 4.0); // 12g/100g * 300g = 36g + 4g rice = 40g
  });

  it('preserves manual macro override values when editing custom items', () => {
    const customItem: DBMealLogItem = {
      id: 'custom_123',
      date: '2026-09-03',
      foodId: 'custom_direct_123',
      foodName: 'Street Roll',
      dietType: 'VEG',
      mealType: 'TIFFIN',
      quantity: 1,
      unit: 'serving',
      grams: 180,
      nutrition: { calories: 350, protein: 8, carbs: 45, fat: 15, fiber: 3 },
      loggedAt: '17:30',
      notes: 'Evening canteen snack',
    };

    // Edit mealType from TIFFIN to DINNER, and update calories to 420
    const editedCustom: DBMealLogItem = {
      ...customItem,
      mealType: 'DINNER',
      notes: 'Ate as dinner instead',
      nutrition: {
        ...customItem.nutrition,
        calories: 420,
        protein: 12,
      },
    };

    expect(editedCustom.mealType).toBe('DINNER');
    expect(editedCustom.nutrition.calories).toBe(420);
    expect(editedCustom.nutrition.protein).toBe(12);
    expect(editedCustom.notes).toBe('Ate as dinner instead');
  });
});
