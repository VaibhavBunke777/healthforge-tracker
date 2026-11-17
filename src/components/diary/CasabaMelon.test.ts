import { describe, it, expect } from 'vitest';
import { DEFAULT_FOODS } from '../../data/defaultFoods';
import { calculateFoodNutrition } from '../../utils/nutritionMath';
import { DBMealLogItem } from '../../database/db';

describe('Casaba Melon (1 Slice) Food Entry & Logging', () => {
  const casabaFood = DEFAULT_FOODS.find((f) => f.id === 'fruit_casaba_melon_slice');

  it('exists in default foods database with accurate USDA nutrition profile', () => {
    expect(casabaFood).toBeDefined();
    expect(casabaFood?.name).toBe('Casaba Melon (1 Slice)');
    expect(casabaFood?.category).toBe('Fruit');
    expect(casabaFood?.dietType).toBe('VEG');
    expect(casabaFood?.per100g.calories).toBe(28);
    expect(casabaFood?.per100g.protein).toBe(1.1);
    expect(casabaFood?.per100g.carbs).toBe(6.6);
    expect(casabaFood?.per100g.fat).toBe(0.1);
    expect(casabaFood?.per100g.fiber).toBe(0.9);
    expect(casabaFood?.per100g.vitaminC).toBe(21.8);
    expect(casabaFood?.per100g.potassium).toBe(182);
  });

  it('calculates accurate nutrition for 1 medium slice (160g)', () => {
    expect(casabaFood).toBeDefined();
    const nutrition = calculateFoodNutrition(casabaFood!, 1, 'piece', 'Normal');

    expect(nutrition.calories).toBe(45); // 160 * 28 / 100 = 44.8 -> 45 kcal
    expect(nutrition.protein).toBe(1.8); // 160 * 1.1 / 100 = 1.76 -> 1.8g
    expect(nutrition.carbs).toBe(10.6); // 160 * 6.6 / 100 = 10.56 -> 10.6g
    expect(nutrition.fat).toBe(0.2); // 160 * 0.1 / 100 = 0.16 -> 0.2g
    expect(nutrition.fiber).toBe(1.4); // 160 * 0.9 / 100 = 1.44 -> 1.4g
  });

  it('calculates accurate nutrition for 1 large slice wedge (200g)', () => {
    expect(casabaFood).toBeDefined();
    const nutrition = calculateFoodNutrition(casabaFood!, 1, 'serving', 'Normal');

    expect(nutrition.calories).toBe(56); // 200 * 28 / 100 = 56 kcal
    expect(nutrition.protein).toBe(2.2); // 200 * 1.1 / 100 = 2.2g
    expect(nutrition.carbs).toBe(13.2); // 200 * 6.6 / 100 = 13.2g
    expect(nutrition.fat).toBe(0.2); // 200 * 0.1 / 100 = 0.2g
    expect(nutrition.fiber).toBe(1.8); // 200 * 0.9 / 100 = 1.8g
  });

  it('calculates accurate nutrition for 1 bowl cubed (170g)', () => {
    expect(casabaFood).toBeDefined();
    const nutrition = calculateFoodNutrition(casabaFood!, 1, 'bowl', 'Normal');

    expect(nutrition.calories).toBe(48); // 170 * 28 / 100 = 47.6 -> 48 kcal
    expect(nutrition.protein).toBe(1.9); // 170 * 1.1 / 100 = 1.87 -> 1.9g
    expect(nutrition.carbs).toBe(11.2); // 170 * 6.6 / 100 = 11.22 -> 11.2g
  });

  it('can be logged distinctly for both Vaibhav and Manav', () => {
    const nutrition = calculateFoodNutrition(casabaFood!, 1, 'piece', 'Normal');

    const vaibhavLog: DBMealLogItem = {
      id: 'log_casaba_vaibhav_test',
      date: '2026-09-04',
      userId: 'vaibhav',
      foodId: casabaFood!.id,
      foodName: casabaFood!.name,
      dietType: casabaFood!.dietType,
      mealType: 'TIFFIN',
      quantity: 1,
      unit: 'piece',
      grams: 160,
      oilLevel: 'Normal',
      nutrition,
      loggedAt: '05:25 PM',
    };

    const manavLog: DBMealLogItem = {
      id: 'log_casaba_manav_test',
      date: '2026-09-04',
      userId: 'manav',
      foodId: casabaFood!.id,
      foodName: casabaFood!.name,
      dietType: casabaFood!.dietType,
      mealType: 'TIFFIN',
      quantity: 1,
      unit: 'piece',
      grams: 160,
      oilLevel: 'Normal',
      nutrition,
      loggedAt: '05:25 PM',
    };

    expect(vaibhavLog.userId).toBe('vaibhav');
    expect(manavLog.userId).toBe('manav');
    expect(vaibhavLog.nutrition.calories).toBe(45);
    expect(manavLog.nutrition.calories).toBe(45);
  });
});
