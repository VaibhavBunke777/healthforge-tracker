import { describe, it, expect } from 'vitest';
import { DEFAULT_FOODS } from '../data/defaultFoods';
import { WEEKLY_HOSTEL_MENU } from '../data/hostelMenu';
import { DEFAULT_APP_SETTINGS, getDefaultMealTemplates } from '../database/db';
import {
  generateSmartPlateCombos,
  recalculateCombo,
  buildComboItem,
  comboToTemplateItems,
  isSweetFood,
  isOilyFood,
} from './plateSolver';

describe('Smart Plate Combo Solver & Meal Templates', () => {
  it('generates a single ultra-optimized meal combo based strictly on hostel menu for Monday Lunch within 800 kcal barrier and zero whey', () => {
    const combos = generateSmartPlateCombos({
      allFoods: DEFAULT_FOODS,
      dayOfWeek: 'MONDAY',
      mealType: 'LUNCH',
      targetCalories: 600,
      targetProtein: 35,
      dietFilter: 'ALL',
      includeStaples: true,
      calibration: DEFAULT_APP_SETTINGS.servingCalibration,
    });

    // Strictly returns just 1 ultra-optimized meal as requested
    expect(combos.length).toBe(1);
    const combo = combos[0];

    // Strictly enforces <= 800 calorie barrier
    expect(combo.totalNutrition.calories).toBeLessThanOrEqual(800);
    expect(combo.totalNutrition.calories).toBeGreaterThan(150);

    // Protein is maximized
    expect(combo.totalNutrition.protein).toBeGreaterThanOrEqual(20);
    expect(combo.proteinDensity).toBeGreaterThan(0);

    // Carbs and fat are minimized
    expect(combo.totalNutrition.carbs).toBeLessThan(120);
    expect(combo.totalNutrition.fat).toBeLessThan(40);

    // Zero whey guarantee
    for (const item of combo.items) {
      expect(item.food.id.toLowerCase()).not.toContain('whey');
      expect(item.food.name.toLowerCase()).not.toContain('whey');
    }

    // Has required metadata & tags
    expect(combo.tags).toContain('Max Protein');
    expect(combo.tags).toContain('< 800 kcal');
    expect(combo.tags).toContain('Zero Whey');
    expect(combo.tags).toContain('Zero Oil');
    expect(combo.tags).toContain('No Thepla / Puri');
    expect(combo.items.length).toBeGreaterThanOrEqual(2);

    // Monday Lunch MUST have Paneer Matar, Dal Tadka, Buttermilk, Roti, Salad - NO EGGS!
    const itemIds = combo.items.map((it) => it.food.id);
    expect(itemIds).not.toContain('staple_boiled_egg_whole');
    expect(itemIds).not.toContain('staple_egg_white');
  });

  it('strictly respects VEG diet filter when generating combos on Non-Veg days (Wednesday Dinner)', () => {
    const vegCombos = generateSmartPlateCombos({
      allFoods: DEFAULT_FOODS,
      dayOfWeek: 'WEDNESDAY',
      mealType: 'DINNER',
      targetCalories: 550,
      targetProtein: 30,
      dietFilter: 'VEG',
      includeStaples: true,
      calibration: DEFAULT_APP_SETTINGS.servingCalibration,
    });

    expect(vegCombos.length).toBe(1);
    for (const combo of vegCombos) {
      for (const item of combo.items) {
        expect(item.food.dietType).toBe('VEG');
      }
      const ids = combo.items.map((it) => it.food.id);
      expect(ids).not.toContain('wed_chicken_biryani');
      expect(ids).toContain('fri_palak_paneer');
    }
  });

  it('enforces strict menu adherence, <= 800 kcal barrier, and meal-specific constraints across all 7 days and 4 meal types', () => {
    const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] as const;
    const meals = ['BREAKFAST', 'LUNCH', 'TIFFIN', 'DINNER'] as const;

    for (const day of days) {
      const dayMenu = WEEKLY_HOSTEL_MENU.find((d) => d.day === day)!;
      for (const meal of meals) {
        const mealPlan = dayMenu.meals.find((m) => m.mealType === meal)!;
        const validMenuIds = new Set([...mealPlan.foodIds, ...(mealPlan.sidesFoodIds || [])]);

        const combos = generateSmartPlateCombos({
          allFoods: DEFAULT_FOODS,
          dayOfWeek: day,
          mealType: meal,
          targetCalories: 750,
          targetProtein: 40,
          dietFilter: 'ALL',
          includeStaples: true,
          calibration: DEFAULT_APP_SETTINGS.servingCalibration,
        });

        expect(combos.length).toBe(1);
        const combo = combos[0];

        // 1. HARD BARRIER: Strictly <= 800 calories
        expect(combo.totalNutrition.calories).toBeLessThanOrEqual(800);
        if (meal !== 'TIFFIN') {
          expect(combo.totalNutrition.protein).toBeGreaterThan(10);
        }

        // 2. ZERO WHEY & ZERO SWEETS (Clean Fuel Protocol)
        for (const item of combo.items) {
          expect(item.food.id.toLowerCase()).not.toContain('whey');
          expect(item.food.name.toLowerCase()).not.toContain('whey');
          expect(isSweetFood(item.food)).toBe(false);

          // 3. MENU INTEGRITY: Every item MUST exist in that meal's specific menu!
          expect(validMenuIds.has(item.food.id)).toBe(true);
        }

        const itemIds = combo.items.map((it) => it.food.id);

        // 4. CLEAN FUEL AVOIDANCE: Avoid oily theplas, puris, parathas, dosas, vadas, french fries, maida & white bread
        expect(itemIds).not.toContain('wed_methi_thepla');
        expect(itemIds).not.toContain('sun_aalu_paratha');
        expect(itemIds).not.toContain('sat_puri_bhaji');
        expect(itemIds).not.toContain('tue_methi_puri');
        expect(itemIds).not.toContain('wed_vada');
        expect(itemIds).not.toContain('thu_masala_dosa');
        expect(itemIds).not.toContain('thu_uttapam');
        expect(itemIds).not.toContain('mon_poha_sev');
        expect(itemIds).not.toContain('mon_french_fry');
        expect(itemIds).not.toContain('wed_karela_fry');
        expect(itemIds).not.toContain('mon_bhindi_fry');
        expect(itemIds).not.toContain('thu_kadhi_pakoda');
        expect(itemIds).not.toContain('fri_sev_bhaji');
        expect(itemIds).not.toContain('sun_boondi_raita');
        expect(itemIds).not.toContain('side_butter_pat');
        expect(itemIds).not.toContain('staple_roti_butter');
        expect(itemIds).not.toContain('fri_pani_puri');
        expect(itemIds).not.toContain('tue_samosa');
        expect(itemIds).not.toContain('mon_bread_pakoda');
        expect(itemIds).not.toContain('thu_veg_maggi');
        expect(itemIds).not.toContain('sat_veg_burger');
        expect(itemIds).not.toContain('wed_chole_kulche');
        expect(itemIds).not.toContain('sun_dahi_papadi_chaat');
        expect(itemIds).not.toContain('staple_bread_peanut_butter');
        expect(itemIds).not.toContain('staple_bread_butter');
        expect(itemIds).not.toContain('staple_bread_jam');
        expect(itemIds).not.toContain('staple_bread_nutella');
        expect(itemIds).not.toContain('thu_dal_makhani');
        expect(itemIds).not.toContain('sat_methi_malai_matar');
        expect(itemIds).not.toContain('mon_kaju_curry');
        expect(itemIds).not.toContain('sun_egg_bhurji');
        expect(itemIds).not.toContain('staple_omelette');
        expect(itemIds).not.toContain('staple_omelette_single');

        // Wednesday Lunch clean substitution: No deep-fried bhature, replaces with clean boiled chana dal!
        if (day === 'WEDNESDAY' && meal === 'LUNCH') {
          expect(itemIds).not.toContain('fri_chole_bhature');
          expect(itemIds).toContain('fri_chana_dal');
        }

        // 5. BOILED EGGS CONSTRAINT: Boiled eggs / egg whites can ONLY appear in Breakfast
        if (meal !== 'BREAKFAST') {
          expect(itemIds).not.toContain('staple_boiled_egg_whole');
          expect(itemIds).not.toContain('staple_egg_white');
          expect(itemIds).not.toContain('staple_omelette');
          expect(itemIds).not.toContain('staple_omelette_single');
        }

        // 6. ROTI & RICE CONSTRAINT: Roti & plain rice can ONLY appear in Lunch and Dinner
        if (meal === 'BREAKFAST' || meal === 'TIFFIN') {
          expect(itemIds).not.toContain('staple_roti_plain');
          expect(itemIds).not.toContain('staple_roti_butter');
          expect(itemIds).not.toContain('staple_rice_plain');
          expect(itemIds).not.toContain('mon_jeera_rice');
        }

        // 7. TIFFIN CONSTRAINT: Clean refreshments only, no dals, no boiled eggs, no rotis, no rice
        if (meal === 'TIFFIN') {
          expect(itemIds).not.toContain('mon_dal_tadka');
          expect(itemIds).not.toContain('sat_dal_fry');
          expect(itemIds).not.toContain('staple_roti_plain');
          expect(itemIds).not.toContain('staple_rice_plain');
          expect(itemIds).not.toContain('staple_boiled_egg_whole');
        }
      }
    }
  });

  it('dynamically recalculates combo nutrition and matchScore when item quantities are adjusted', () => {
    const combos = generateSmartPlateCombos({
      allFoods: DEFAULT_FOODS,
      dayOfWeek: 'TUESDAY',
      mealType: 'BREAKFAST',
      targetCalories: 500,
      targetProtein: 30,
      dietFilter: 'EGG',
      includeStaples: true,
      calibration: DEFAULT_APP_SETTINGS.servingCalibration,
    });

    const first = combos[0];
    const baseCalories = first.totalNutrition.calories;

    // Increase quantity of first item by +1
    const updatedFirstItem = buildComboItem(
      first.items[0].food,
      first.items[0].quantity + 1,
      first.items[0].unit,
      first.items[0].role,
      DEFAULT_APP_SETTINGS.servingCalibration
    );

    const recalculated = recalculateCombo(
      {
        ...first,
        items: [updatedFirstItem, ...first.items.slice(1)],
      },
      500,
      30,
      DEFAULT_APP_SETTINGS.servingCalibration
    );

    expect(recalculated.totalNutrition.calories).toBeGreaterThan(baseCalories);
    const tplItems = comboToTemplateItems(recalculated);
    expect(tplItems.length).toBe(recalculated.items.length);
    expect(tplItems[0].quantity).toBe(first.items[0].quantity + 1);
  });

  it('builds valid default starter Meal Templates with accurate aggregated macros', () => {
    const defaultTemplates = getDefaultMealTemplates();
    expect(defaultTemplates.length).toBeGreaterThanOrEqual(4);

    for (const tpl of defaultTemplates) {
      expect(tpl.items.length).toBeGreaterThanOrEqual(3);
      expect(tpl.totalNutrition.calories).toBeGreaterThan(250);
      expect(tpl.totalNutrition.protein).toBeGreaterThan(20);
    }
  });
});
