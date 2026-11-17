import { describe, it, expect } from 'vitest';
import { DEFAULT_FOODS } from '../../data/defaultFoods';
import { calculateFoodNutrition } from '../../utils/nutritionMath';
import { DBMealLogItem } from '../../database/db';

describe('Haldiram Faradi Chewda (512 kcal, 12.2g protein per 100g packet)', () => {
  const chewdaFood = DEFAULT_FOODS.find((f) => f.id === 'snack_haldiram_faradi_chewda');

  it('exists in DEFAULT_FOODS database with exact requested nutrition profile (512 kcal & 12.2g protein per 100g)', () => {
    expect(chewdaFood).toBeDefined();
    expect(chewdaFood?.name).toBe('Haldiram Faradi Chewda');
    expect(chewdaFood?.category).toBe('Snack/Tiffin');
    expect(chewdaFood?.dietType).toBe('VEG');
    expect(chewdaFood?.isHostelMenu).toBe(false);

    // Exact user specifications
    expect(chewdaFood?.per100g.calories).toBe(512);
    expect(chewdaFood?.per100g.protein).toBe(12.2);

    // Complete macronutrient profile
    expect(chewdaFood?.per100g.carbs).toBe(51.5);
    expect(chewdaFood?.per100g.fat).toBe(28.6);
    expect(chewdaFood?.per100g.fiber).toBe(4.0);
    expect(chewdaFood?.per100g.sugar).toBe(6.0);
    expect(chewdaFood?.per100g.sodium).toBe(420);
    expect(chewdaFood?.confidence).toBe('High');
  });

  it('has 100g default serving representing 1 chewda packet', () => {
    expect(chewdaFood).toBeDefined();
    expect(chewdaFood?.defaultServing.amount).toBe(1);
    expect(chewdaFood?.defaultServing.unit).toBe('serving');
    expect(chewdaFood?.defaultServing.grams).toBe(100);

    const packetOption = chewdaFood?.servingOptions.find((o) => o.label.includes('1 packet (100g)'));
    expect(packetOption).toBeDefined();
    expect(packetOption?.grams).toBe(100);
  });

  it('calculates exact nutrition for 1 full packet (100g)', () => {
    expect(chewdaFood).toBeDefined();
    const nutrition = calculateFoodNutrition(chewdaFood!, 1, 'serving', 'Normal');

    expect(nutrition.calories).toBe(512);
    expect(nutrition.protein).toBe(12.2);
    expect(nutrition.carbs).toBe(51.5);
    expect(nutrition.fat).toBe(28.6);
    expect(nutrition.fiber).toBe(4.0);
    expect(nutrition.sugar).toBe(6.0);
    expect(nutrition.sodium).toBe(420);
  });

  it('calculates accurate nutrition for half packet (50g)', () => {
    expect(chewdaFood).toBeDefined();
    const nutrition = calculateFoodNutrition(chewdaFood!, 0.5, 'serving', 'Normal');

    expect(nutrition.calories).toBe(256); // 512 * 0.5 = 256
    expect(nutrition.protein).toBe(6.1); // 12.2 * 0.5 = 6.1
    expect(nutrition.carbs).toBe(25.8); // 51.5 * 0.5 = 25.75 -> 25.8
    expect(nutrition.fat).toBe(14.3); // 28.6 * 0.5 = 14.3
    expect(nutrition.fiber).toBe(2.0); // 4.0 * 0.5 = 2.0
  });

  it('calculates accurate nutrition for large packet (200g)', () => {
    expect(chewdaFood).toBeDefined();
    const nutrition = calculateFoodNutrition(chewdaFood!, 2, 'serving', 'Normal');

    expect(nutrition.calories).toBe(1024); // 512 * 2 = 1024
    expect(nutrition.protein).toBe(24.4); // 12.2 * 2 = 24.4
    expect(nutrition.carbs).toBe(103.0); // 51.5 * 2 = 103.0
    expect(nutrition.fat).toBe(57.2); // 28.6 * 2 = 57.2
  });

  it('calculates accurate nutrition for arbitrary custom gram input (e.g., 40g snack portion)', () => {
    expect(chewdaFood).toBeDefined();
    const nutrition = calculateFoodNutrition(chewdaFood!, 40, 'g', 'Normal');

    expect(nutrition.calories).toBe(205); // 40 * 512 / 100 = 204.8 -> 205
    expect(nutrition.protein).toBe(4.9); // 40 * 12.2 / 100 = 4.88 -> 4.9
    expect(nutrition.carbs).toBe(20.6); // 40 * 51.5 / 100 = 20.6
    expect(nutrition.fat).toBe(11.4); // 40 * 28.6 / 100 = 11.44 -> 11.4
  });

  it('matches all common search queries through name, hindiName, and aliases', () => {
    expect(chewdaFood).toBeDefined();
    const testQueries = [
      'faradi chewda',
      'faradi chewda haldiram',
      'haldiram faradi chewda',
      'haldiram farali chivda',
      'farali chivda',
      'farali chewda',
      'chewda packet',
      'haldiram chewda',
    ];

    for (const query of testQueries) {
      const q = query.toLowerCase().trim();
      const matchesName = chewdaFood!.name.toLowerCase().includes(q);
      const matchesHindi = chewdaFood!.hindiName?.toLowerCase().includes(q);
      const matchesAliases = chewdaFood!.aliases?.some((a) => a.toLowerCase().includes(q));

      const isFound = matchesName || matchesHindi || matchesAliases;
      expect(isFound, `Expected query "${query}" to match chewda food entry`).toBe(true);
    }
  });

  it('can be logged distinctly for both Vaibhav and Manav as a snack log', () => {
    expect(chewdaFood).toBeDefined();
    const nutrition = calculateFoodNutrition(chewdaFood!, 1, 'serving', 'Normal');

    const vaibhavLog: DBMealLogItem = {
      id: 'log_chewda_vaibhav_test',
      date: '2026-09-07',
      userId: 'vaibhav',
      foodId: chewdaFood!.id,
      foodName: chewdaFood!.name,
      dietType: chewdaFood!.dietType,
      mealType: 'SNACK',
      quantity: 1,
      unit: 'serving',
      grams: 100,
      oilLevel: 'Normal',
      nutrition,
      loggedAt: '09:15',
    };

    const manavLog: DBMealLogItem = {
      id: 'log_chewda_manav_test',
      date: '2026-09-07',
      userId: 'manav',
      foodId: chewdaFood!.id,
      foodName: chewdaFood!.name,
      dietType: chewdaFood!.dietType,
      mealType: 'TIFFIN',
      quantity: 0.5,
      unit: 'serving',
      grams: 50,
      oilLevel: 'Normal',
      nutrition: calculateFoodNutrition(chewdaFood!, 0.5, 'serving', 'Normal'),
      loggedAt: '17:30',
    };

    expect(vaibhavLog.userId).toBe('vaibhav');
    expect(vaibhavLog.nutrition.calories).toBe(512);
    expect(vaibhavLog.nutrition.protein).toBe(12.2);

    expect(manavLog.userId).toBe('manav');
    expect(manavLog.nutrition.calories).toBe(256);
    expect(manavLog.nutrition.protein).toBe(6.1);
  });
});
