import { describe, it, expect } from 'vitest';
import { DEFAULT_FOODS } from '../../data/defaultFoods';
import { calculateFoodNutrition } from '../../utils/nutritionMath';
import { DBMealLogItem } from '../../database/db';

describe('Yoga Bar Multigrain Energy Bar Flavors & Nutrition (from official packaging screenshot)', () => {
  const chocoBar = DEFAULT_FOODS.find((f) => f.id === 'snack_yogabar_chocolate_chunk_nut');
  const nutsSeedsBar = DEFAULT_FOODS.find((f) => f.id === 'snack_yogabar_nuts_seeds');
  const orangeBar = DEFAULT_FOODS.find((f) => f.id === 'snack_yogabar_orange_cashew');
  const vanillaBar = DEFAULT_FOODS.find((f) => f.id === 'snack_yogabar_vanilla_almond');

  it('contains all four distinct Yoga Bar Multigrain Energy Bar flavors with 35g serving size', () => {
    expect(chocoBar).toBeDefined();
    expect(nutsSeedsBar).toBeDefined();
    expect(orangeBar).toBeDefined();
    expect(vanillaBar).toBeDefined();

    expect(chocoBar?.category).toBe('Snack/Tiffin');
    expect(nutsSeedsBar?.category).toBe('Snack/Tiffin');
    expect(orangeBar?.category).toBe('Snack/Tiffin');
    expect(vanillaBar?.category).toBe('Snack/Tiffin');

    expect(chocoBar?.defaultServing.grams).toBe(35);
    expect(nutsSeedsBar?.defaultServing.grams).toBe(35);
    expect(orangeBar?.defaultServing.grams).toBe(35);
    expect(vanillaBar?.defaultServing.grams).toBe(35);
  });

  it('calculates exact nutrition for Chocolate Chunk Nut matching screenshot (35g bar)', () => {
    expect(chocoBar).toBeDefined();
    const nutrition = calculateFoodNutrition(chocoBar!, 1, 'piece', 'Normal');

    expect(nutrition.calories).toBe(137);
    expect(nutrition.protein).toBe(3.8);
    expect(nutrition.carbs).toBe(23.5);
    expect(nutrition.fat).toBe(4.0);
    expect(nutrition.fiber).toBe(4.0);
    expect(nutrition.sugar).toBe(10.8);
    expect(nutrition.sodium).toBe(39); // 38.5 mg rounded to nearest integer
  });

  it('calculates exact nutrition for Nuts & Seeds matching screenshot (35g bar)', () => {
    expect(nutsSeedsBar).toBeDefined();
    const nutrition = calculateFoodNutrition(nutsSeedsBar!, 1, 'piece', 'Normal');

    expect(nutrition.calories).toBe(145);
    expect(nutrition.protein).toBe(4.2);
    expect(nutrition.carbs).toBe(20.3);
    expect(nutrition.fat).toBe(6.0);
    expect(nutrition.fiber).toBe(3.2);
    expect(nutrition.sugar).toBe(8.8);
    expect(nutrition.sodium).toBe(17); // 17.3 mg rounded to nearest integer
  });

  it('calculates exact nutrition for Orange Cashew matching screenshot (35g bar)', () => {
    expect(orangeBar).toBeDefined();
    const nutrition = calculateFoodNutrition(orangeBar!, 1, 'piece', 'Normal');

    expect(nutrition.calories).toBe(150);
    expect(nutrition.protein).toBe(4.6);
    expect(nutrition.carbs).toBe(20.7);
    expect(nutrition.fat).toBe(6.1);
    expect(nutrition.fiber).toBe(2.8);
    expect(nutrition.sugar).toBe(9.9);
    expect(nutrition.sodium).toBe(132); // 132.0 mg
  });

  it('calculates exact nutrition for Vanilla Almond matching screenshot (35g bar)', () => {
    expect(vanillaBar).toBeDefined();
    const nutrition = calculateFoodNutrition(vanillaBar!, 1, 'piece', 'Normal');

    expect(nutrition.calories).toBe(127);
    expect(nutrition.protein).toBe(4.2);
    expect(nutrition.carbs).toBe(20.0);
    expect(nutrition.fat).toBe(4.2);
    expect(nutrition.fiber).toBe(3.9);
    expect(nutrition.sugar).toBe(8.0);
    expect(nutrition.sodium).toBe(18); // 17.9 mg rounded to nearest integer
  });

  it('verifies distinct nutrient differences across all 4 flavors from packaging', () => {
    // Highest energy is Orange Cashew (150 kcal), lowest is Vanilla Almond (127 kcal)
    expect(orangeBar!.per100g.calories).toBeGreaterThan(chocoBar!.per100g.calories);
    expect(chocoBar!.per100g.calories).toBeGreaterThan(vanillaBar!.per100g.calories);

    // Protein: Orange Cashew (4.6g per bar / 13.1g/100g) > Nuts & Seeds / Vanilla (4.2g per bar / 12g/100g) > Choco (3.8g / 10.9g/100g)
    expect(orangeBar!.per100g.protein).toBe(13.1);
    expect(nutsSeedsBar!.per100g.protein).toBe(12.0);
    expect(vanillaBar!.per100g.protein).toBe(12.0);
    expect(chocoBar!.per100g.protein).toBe(10.9);

    // Fat: Orange Cashew (6.1g) & Nuts & Seeds (6.0g) > Vanilla (4.2g) & Choco (4.0g)
    expect(orangeBar!.per100g.fat).toBe(17.4);
    expect(nutsSeedsBar!.per100g.fat).toBe(17.1);
    expect(vanillaBar!.per100g.fat).toBe(12.0);
    expect(chocoBar!.per100g.fat).toBe(11.4);

    // Carbs: Choco (23.5g) > Orange Cashew (20.7g) > Nuts & Seeds (20.3g) > Vanilla (20.0g)
    expect(chocoBar!.per100g.carbs).toBe(67.1);
    expect(orangeBar!.per100g.carbs).toBe(59.1);
    expect(nutsSeedsBar!.per100g.carbs).toBe(58.0);
    expect(vanillaBar!.per100g.carbs).toBe(57.1);

    // Sodium: Orange Cashew has significantly higher sodium (132mg per bar / 377.1mg/100g)
    expect(orangeBar!.per100g.sodium).toBeGreaterThan(chocoBar!.per100g.sodium!);
    expect(orangeBar!.per100g.sodium).toBeGreaterThan(nutsSeedsBar!.per100g.sodium!);
  });

  it('matches searches for "yoga bar" and individual flavor queries including user typos', () => {
    const searchAll = (query: string) =>
      DEFAULT_FOODS.filter((f) => {
        const q = query.toLowerCase();
        const matchesName = f.name.toLowerCase().includes(q);
        const matchesHindi = f.hindiName?.toLowerCase().includes(q);
        const matchesCategory = f.category.toLowerCase().includes(q);
        const matchesAliases = f.aliases?.some((a) => a.toLowerCase().includes(q));
        return matchesName || matchesHindi || matchesCategory || matchesAliases;
      });

    // "yoga bar" query returns all 4 bars
    const allYogaBars = searchAll('yoga bar');
    expect(allYogaBars.length).toBeGreaterThanOrEqual(4);
    expect(allYogaBars.some((f) => f.id === 'snack_yogabar_chocolate_chunk_nut')).toBe(true);
    expect(allYogaBars.some((f) => f.id === 'snack_yogabar_nuts_seeds')).toBe(true);
    expect(allYogaBars.some((f) => f.id === 'snack_yogabar_orange_cashew')).toBe(true);
    expect(allYogaBars.some((f) => f.id === 'snack_yogabar_vanilla_almond')).toBe(true);

    // "cholocate chunk nut" with user typo matches Chocolate Chunk Nut
    const chocoResults = searchAll('cholocate chunk nut');
    expect(chocoResults.some((f) => f.id === 'snack_yogabar_chocolate_chunk_nut')).toBe(true);

    // "nuts and seeds" matches Nuts & Seeds
    const nutsResults = searchAll('nuts and seeds');
    expect(nutsResults.some((f) => f.id === 'snack_yogabar_nuts_seeds')).toBe(true);

    // "orange cashew" matches Orange Cashew
    const orangeResults = searchAll('orange cashew');
    expect(orangeResults.some((f) => f.id === 'snack_yogabar_orange_cashew')).toBe(true);

    // "vanilla almond" matches Vanilla Almond
    const vanillaResults = searchAll('vanilla almond');
    expect(vanillaResults.some((f) => f.id === 'snack_yogabar_vanilla_almond')).toBe(true);
  });

  it('supports distinct logging for both Vaibhav and Manav with updated packaging values', () => {
    const chocoNut = calculateFoodNutrition(chocoBar!, 1, 'piece', 'Normal');
    const nutsNut = calculateFoodNutrition(nutsSeedsBar!, 1, 'piece', 'Normal');

    const vaibhavLog: DBMealLogItem = {
      id: 'log_yogabar_choco_vaibhav',
      date: '2026-09-05',
      userId: 'vaibhav',
      foodId: chocoBar!.id,
      foodName: chocoBar!.name,
      dietType: chocoBar!.dietType,
      mealType: 'SNACK',
      quantity: 1,
      unit: 'piece',
      grams: 35,
      oilLevel: 'Normal',
      nutrition: chocoNut,
      loggedAt: '04:30 PM',
    };

    const manavLog: DBMealLogItem = {
      id: 'log_yogabar_nuts_manav',
      date: '2026-09-05',
      userId: 'manav',
      foodId: nutsSeedsBar!.id,
      foodName: nutsSeedsBar!.name,
      dietType: nutsSeedsBar!.dietType,
      mealType: 'SNACK',
      quantity: 1,
      unit: 'piece',
      grams: 35,
      oilLevel: 'Normal',
      nutrition: nutsNut,
      loggedAt: '04:30 PM',
    };

    expect(vaibhavLog.userId).toBe('vaibhav');
    expect(vaibhavLog.nutrition.calories).toBe(137);
    expect(vaibhavLog.nutrition.protein).toBe(3.8);
    expect(vaibhavLog.nutrition.carbs).toBe(23.5);
    expect(vaibhavLog.nutrition.fat).toBe(4.0);

    expect(manavLog.userId).toBe('manav');
    expect(manavLog.nutrition.calories).toBe(145);
    expect(manavLog.nutrition.protein).toBe(4.2);
    expect(manavLog.nutrition.carbs).toBe(20.3);
    expect(manavLog.nutrition.fat).toBe(6.0);
  });
});
