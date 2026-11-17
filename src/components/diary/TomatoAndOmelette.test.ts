import { describe, it, expect } from 'vitest';
import { DEFAULT_FOODS } from '../../data/defaultFoods';
import { calculateFoodNutrition } from '../../utils/nutritionMath';
import { DBMealLogItem } from '../../database/db';

describe('Tomato (1 Ladle) & Omelette Food Section Entries & Logging', () => {
  const tomatoSalad = DEFAULT_FOODS.find((f) => f.id === 'side_tomato_salad');
  const tomatoCurry = DEFAULT_FOODS.find((f) => f.id === 'sabzi_tamatar_curry');
  const doubleOmelette = DEFAULT_FOODS.find((f) => f.id === 'staple_omelette');
  const singleOmelette = DEFAULT_FOODS.find((f) => f.id === 'staple_omelette_single');

  it('exists in default foods database with accurate raw tomato nutrition profile', () => {
    expect(tomatoSalad).toBeDefined();
    expect(tomatoSalad?.name).toContain('Tomato');
    expect(tomatoSalad?.category).toBe('Salad/Side');
    expect(tomatoSalad?.dietType).toBe('VEG');
    expect(tomatoSalad?.defaultServing.unit).toBe('ladle');
    expect(tomatoSalad?.defaultServing.grams).toBe(80);
    expect(tomatoSalad?.per100g.calories).toBe(18);
    expect(tomatoSalad?.per100g.protein).toBe(0.9);
    expect(tomatoSalad?.per100g.carbs).toBe(3.9);
    expect(tomatoSalad?.per100g.fat).toBe(0.2);
    expect(tomatoSalad?.per100g.fiber).toBe(1.2);
    expect(tomatoSalad?.per100g.vitaminC).toBe(13.7);
    expect(tomatoSalad?.per100g.potassium).toBe(237);
  });

  it('calculates accurate nutrition for 1 ladle tomato (80g)', () => {
    expect(tomatoSalad).toBeDefined();
    const nutrition = calculateFoodNutrition(tomatoSalad!, 1, 'ladle', 'Normal');

    expect(nutrition.calories).toBe(14); // 80 * 18 / 100 = 14.4 -> 14 kcal
    expect(nutrition.protein).toBe(0.7); // 80 * 0.9 / 100 = 0.72 -> 0.7g
    expect(nutrition.carbs).toBe(3.1); // 80 * 3.9 / 100 = 3.12 -> 3.1g
    expect(nutrition.fat).toBe(0.2); // 80 * 0.2 / 100 = 0.16 -> 0.2g
    expect(nutrition.fiber).toBe(1.0); // 80 * 1.2 / 100 = 0.96 -> 1.0g
  });

  it('calculates accurate nutrition for 1 medium tomato piece (90g)', () => {
    expect(tomatoSalad).toBeDefined();
    const nutrition = calculateFoodNutrition(tomatoSalad!, 1, 'piece', 'Normal');

    expect(nutrition.calories).toBe(16); // 90 * 18 / 100 = 16.2 -> 16 kcal
    expect(nutrition.protein).toBe(0.8); // 90 * 0.9 / 100 = 0.81 -> 0.8g
    expect(nutrition.carbs).toBe(3.5); // 90 * 3.9 / 100 = 3.51 -> 3.5g
    expect(nutrition.fat).toBe(0.2); // 90 * 0.2 / 100 = 0.18 -> 0.2g
  });

  it('provides cooked Tamatar Sabzi (Tomato Curry) with 1 ladle option', () => {
    expect(tomatoCurry).toBeDefined();
    expect(tomatoCurry?.category).toBe('Sabzi');
    expect(tomatoCurry?.defaultServing.unit).toBe('ladle');
    expect(tomatoCurry?.defaultServing.grams).toBe(120);

    const nutrition = calculateFoodNutrition(tomatoCurry!, 1, 'ladle', 'Normal');
    expect(nutrition.calories).toBe(86); // 120 * 72 / 100 = 86.4 -> 86 kcal
    expect(nutrition.protein).toBe(1.8); // 120 * 1.5 / 100 = 1.8g
  });

  it('provides Omelette (2 eggs) and Omelette (1 egg) with aliases and serving options', () => {
    expect(doubleOmelette).toBeDefined();
    expect(singleOmelette).toBeDefined();

    expect(doubleOmelette?.aliases).toContain('omellete');
    expect(doubleOmelette?.aliases).toContain('omelet');
    expect(singleOmelette?.aliases).toContain('omellete');
    expect(singleOmelette?.aliases).toContain('single egg omelette');

    // 2-egg omelette (110g)
    const doubleNutrition = calculateFoodNutrition(doubleOmelette!, 1, 'piece', 'Normal');
    expect(doubleNutrition.calories).toBe(198); // 110 * 180 / 100 = 198 kcal
    expect(doubleNutrition.protein).toBe(13.0); // 110 * 11.8 / 100 = 12.98 -> 13.0g

    // 1-egg omelette (60g)
    const singleNutrition = calculateFoodNutrition(singleOmelette!, 1, 'piece', 'Normal');
    expect(singleNutrition.calories).toBe(108); // 60 * 180 / 100 = 108 kcal
    expect(singleNutrition.protein).toBe(7.1); // 60 * 11.8 / 100 = 7.08 -> 7.1g
  });

  it('matches searches for "omellete" (with user typo) and "ladle tomato"', () => {
    const searchOmellete = 'omellete';
    const omelleteResults = DEFAULT_FOODS.filter((f) => {
      const q = searchOmellete.toLowerCase();
      const matchesName = f.name.toLowerCase().includes(q);
      const matchesHindi = f.hindiName?.toLowerCase().includes(q);
      const matchesCategory = f.category.toLowerCase().includes(q);
      const matchesAliases = f.aliases?.some((a) => a.toLowerCase().includes(q));
      return matchesName || matchesHindi || matchesCategory || matchesAliases;
    });

    expect(omelleteResults.length).toBeGreaterThanOrEqual(2);
    expect(omelleteResults.some((f) => f.id === 'staple_omelette')).toBe(true);
    expect(omelleteResults.some((f) => f.id === 'staple_omelette_single')).toBe(true);

    const searchTomato = 'ladle tomato';
    const tomatoResults = DEFAULT_FOODS.filter((f) => {
      const q = searchTomato.toLowerCase();
      const matchesName = f.name.toLowerCase().includes(q);
      const matchesHindi = f.hindiName?.toLowerCase().includes(q);
      const matchesCategory = f.category.toLowerCase().includes(q);
      const matchesAliases = f.aliases?.some((a) => a.toLowerCase().includes(q));
      return matchesName || matchesHindi || matchesCategory || matchesAliases;
    });

    expect(tomatoResults.length).toBeGreaterThanOrEqual(1);
    expect(tomatoResults.some((f) => f.id === 'side_tomato_salad')).toBe(true);
  });

  it('supports distinct logging for both Vaibhav and Manav', () => {
    const tomatoNut = calculateFoodNutrition(tomatoSalad!, 1, 'ladle', 'Normal');
    const omeletteNut = calculateFoodNutrition(doubleOmelette!, 1, 'piece', 'Normal');

    const vaibhavTomatoLog: DBMealLogItem = {
      id: 'log_tomato_vaibhav',
      date: '2026-09-05',
      userId: 'vaibhav',
      foodId: tomatoSalad!.id,
      foodName: tomatoSalad!.name,
      dietType: tomatoSalad!.dietType,
      mealType: 'LUNCH',
      quantity: 1,
      unit: 'ladle',
      grams: 80,
      oilLevel: 'Normal',
      nutrition: tomatoNut,
      loggedAt: '01:15 PM',
    };

    const manavOmeletteLog: DBMealLogItem = {
      id: 'log_omelette_manav',
      date: '2026-09-05',
      userId: 'manav',
      foodId: doubleOmelette!.id,
      foodName: doubleOmelette!.name,
      dietType: doubleOmelette!.dietType,
      mealType: 'BREAKFAST',
      quantity: 1,
      unit: 'piece',
      grams: 110,
      oilLevel: 'Normal',
      nutrition: omeletteNut,
      loggedAt: '08:45 AM',
    };

    expect(vaibhavTomatoLog.userId).toBe('vaibhav');
    expect(vaibhavTomatoLog.nutrition.calories).toBe(14);
    expect(vaibhavTomatoLog.quantity).toBe(1);
    expect(vaibhavTomatoLog.unit).toBe('ladle');

    expect(manavOmeletteLog.userId).toBe('manav');
    expect(manavOmeletteLog.nutrition.calories).toBe(198);
    expect(manavOmeletteLog.nutrition.protein).toBe(13.0);
  });
});
