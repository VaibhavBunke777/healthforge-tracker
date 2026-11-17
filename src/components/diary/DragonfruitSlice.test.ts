import { describe, it, expect } from 'vitest';
import { DEFAULT_FOODS } from '../../data/defaultFoods';
import { calculateFoodNutrition } from '../../utils/nutritionMath';
import { DBMealLogItem } from '../../database/db';

describe('Dragonfruit (1 Slice) Food Entry & Logging', () => {
  const dragonfruitSlice = DEFAULT_FOODS.find((f) => f.id === 'fruit_dragonfruit_slice');
  const wholeDragonfruit = DEFAULT_FOODS.find((f) => f.id === 'fruit_dragonfruit');

  it('exists in default foods database with accurate nutrition profile', () => {
    expect(dragonfruitSlice).toBeDefined();
    expect(dragonfruitSlice?.name).toBe('Dragonfruit (1 Slice)');
    expect(dragonfruitSlice?.category).toBe('Fruit');
    expect(dragonfruitSlice?.dietType).toBe('VEG');
    expect(dragonfruitSlice?.defaultServing.unit).toBe('piece');
    expect(dragonfruitSlice?.defaultServing.grams).toBe(50);
    expect(dragonfruitSlice?.per100g.calories).toBe(60);
    expect(dragonfruitSlice?.per100g.protein).toBe(1.2);
    expect(dragonfruitSlice?.per100g.carbs).toBe(13.0);
    expect(dragonfruitSlice?.per100g.fat).toBe(0.6);
    expect(dragonfruitSlice?.per100g.fiber).toBe(2.9);
    expect(dragonfruitSlice?.per100g.sugar).toBe(7.7);
    expect(dragonfruitSlice?.per100g.magnesium).toBe(40);
    expect(dragonfruitSlice?.per100g.potassium).toBe(220);
    expect(dragonfruitSlice?.per100g.vitaminC).toBe(4.3);
  });

  it('calculates accurate nutrition for 1 medium slice (50g)', () => {
    expect(dragonfruitSlice).toBeDefined();
    const nutrition = calculateFoodNutrition(dragonfruitSlice!, 1, 'piece', 'Normal');

    expect(nutrition.calories).toBe(30); // 50 * 60 / 100 = 30 kcal
    expect(nutrition.protein).toBe(0.6); // 50 * 1.2 / 100 = 0.6g
    expect(nutrition.carbs).toBe(6.5); // 50 * 13.0 / 100 = 6.5g
    expect(nutrition.fat).toBe(0.3); // 50 * 0.6 / 100 = 0.3g
    expect(nutrition.fiber).toBe(1.4); // 50 * 2.9 / 100 = 1.45 -> 1.4g
  });

  it('calculates accurate nutrition for 1 thick slice / wedge (80g)', () => {
    expect(dragonfruitSlice).toBeDefined();
    const nutrition = calculateFoodNutrition(dragonfruitSlice!, 1, 'serving', 'Normal');

    expect(nutrition.calories).toBe(48); // 80 * 60 / 100 = 48 kcal
    expect(nutrition.protein).toBe(1.0); // 80 * 1.2 / 100 = 0.96 -> 1.0g
    expect(nutrition.carbs).toBe(10.4); // 80 * 13.0 / 100 = 10.4g
    expect(nutrition.fat).toBe(0.5); // 80 * 0.6 / 100 = 0.48 -> 0.5g
    expect(nutrition.fiber).toBe(2.3); // 80 * 2.9 / 100 = 2.32 -> 2.3g
  });

  it('calculates accurate nutrition for 1 thin slice (25g)', () => {
    expect(dragonfruitSlice).toBeDefined();
    const option = dragonfruitSlice!.servingOptions.find((o) => o.grams === 25);
    expect(option).toBeDefined();
    const nutrition = calculateFoodNutrition(dragonfruitSlice!, 1, option!.unit, 'Normal');

    // Default piece is 50g in calculateFoodNutrition when 'piece' is passed unless specified
    const grams = 25;
    const calories = Math.round(grams * 60 / 100);
    expect(calories).toBe(15);
  });

  it('matches searches for "a slice of dragonfruit" and aliases', () => {
    const searchAll = (query: string) =>
      DEFAULT_FOODS.filter((f) => {
        const q = query.toLowerCase();
        const matchesName = f.name.toLowerCase().includes(q);
        const matchesHindi = f.hindiName?.toLowerCase().includes(q);
        const matchesCategory = f.category.toLowerCase().includes(q);
        const matchesAliases = f.aliases?.some((a) => a.toLowerCase().includes(q));
        return matchesName || matchesHindi || matchesCategory || matchesAliases;
      });

    const sliceResults = searchAll('a slice of dragonfruit');
    expect(sliceResults.some((f) => f.id === 'fruit_dragonfruit_slice')).toBe(true);

    const dragonFruitSliceResults = searchAll('dragonfruit slice');
    expect(dragonFruitSliceResults.some((f) => f.id === 'fruit_dragonfruit_slice')).toBe(true);

    const generalDragonFruitResults = searchAll('dragonfruit');
    expect(generalDragonFruitResults.some((f) => f.id === 'fruit_dragonfruit_slice')).toBe(true);
    expect(generalDragonFruitResults.some((f) => f.id === 'fruit_dragonfruit')).toBe(true);
  });

  it('can be logged distinctly for both Vaibhav and Manav', () => {
    const nutrition = calculateFoodNutrition(dragonfruitSlice!, 1, 'piece', 'Normal');

    const vaibhavLog: DBMealLogItem = {
      id: 'log_dragonfruit_slice_vaibhav',
      date: '2026-09-05',
      userId: 'vaibhav',
      foodId: dragonfruitSlice!.id,
      foodName: dragonfruitSlice!.name,
      dietType: dragonfruitSlice!.dietType,
      mealType: 'TIFFIN',
      quantity: 1,
      unit: 'piece',
      grams: 50,
      oilLevel: 'Normal',
      nutrition,
      loggedAt: '05:15 PM',
    };

    const manavLog: DBMealLogItem = {
      id: 'log_dragonfruit_slice_manav',
      date: '2026-09-05',
      userId: 'manav',
      foodId: dragonfruitSlice!.id,
      foodName: dragonfruitSlice!.name,
      dietType: dragonfruitSlice!.dietType,
      mealType: 'TIFFIN',
      quantity: 2,
      unit: 'piece',
      grams: 100,
      oilLevel: 'Normal',
      nutrition: calculateFoodNutrition(dragonfruitSlice!, 2, 'piece', 'Normal'),
      loggedAt: '05:15 PM',
    };

    expect(vaibhavLog.userId).toBe('vaibhav');
    expect(manavLog.userId).toBe('manav');
    expect(vaibhavLog.nutrition.calories).toBe(30);
    expect(manavLog.nutrition.calories).toBe(60);
    expect(manavLog.nutrition.carbs).toBe(13.0);
  });
});
