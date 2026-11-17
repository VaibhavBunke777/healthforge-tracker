import { describe, it, expect } from 'vitest';
import { WEEKLY_HOSTEL_MENU, HOSTEL_MENU_DISCLAIMER } from './hostelMenu';
import { DEFAULT_FOODS } from './defaultFoods';

describe('Updated Weekly Hostel Mess Menu (November 2026)', () => {
  const foodMap = new Map(DEFAULT_FOODS.map((f) => [f.id, f]));

  it('contains exactly 7 days of menus', () => {
    expect(WEEKLY_HOSTEL_MENU).toHaveLength(7);
    const days = WEEKLY_HOSTEL_MENU.map((d) => d.day);
    expect(days).toEqual([
      'MONDAY',
      'TUESDAY',
      'WEDNESDAY',
      'THURSDAY',
      'FRIDAY',
      'SATURDAY',
      'SUNDAY',
    ]);
  });

  it('every day contains exactly 4 meal slots (Breakfast, Lunch, Tiffin, Dinner)', () => {
    WEEKLY_HOSTEL_MENU.forEach((dayMenu) => {
      expect(dayMenu.meals).toHaveLength(4);
      const mealTypes = dayMenu.meals.map((m) => m.mealType);
      expect(mealTypes).toEqual(['BREAKFAST', 'LUNCH', 'TIFFIN', 'DINNER']);
    });
  });

  it('every single foodId in WEEKLY_HOSTEL_MENU exists in DEFAULT_FOODS', () => {
    WEEKLY_HOSTEL_MENU.forEach((dayMenu) => {
      dayMenu.meals.forEach((meal) => {
        meal.foodIds.forEach((foodId) => {
          const food = foodMap.get(foodId);
          expect(food, `Missing food ID: ${foodId} in ${dayMenu.day} ${meal.mealType}`).toBeDefined();
        });

        meal.sidesFoodIds?.forEach((sideFoodId) => {
          const sideFood = foodMap.get(sideFoodId);
          expect(sideFood, `Missing side food ID: ${sideFoodId} in ${dayMenu.day} ${meal.mealType}`).toBeDefined();
        });
      });
    });
  });

  it('verifies specific dishes from the new menu image', () => {
    // Monday
    const monday = WEEKLY_HOSTEL_MENU.find((d) => d.day === 'MONDAY')!;
    const monBreakfast = monday.meals.find((m) => m.mealType === 'BREAKFAST')!;
    expect(monBreakfast.foodIds).toContain('mon_poha_sev');
    expect(monBreakfast.foodIds).toContain('mon_chana_curry');
    expect(monBreakfast.foodIds).toContain('mon_boiled_chana');

    const monLunch = monday.meals.find((m) => m.mealType === 'LUNCH')!;
    expect(monLunch.foodIds).toContain('mon_paneer_matar');
    expect(monLunch.foodIds).toContain('mon_french_fry');

    const monTiffin = monday.meals.find((m) => m.mealType === 'TIFFIN')!;
    expect(monTiffin.foodIds).toContain('mon_bread_pakoda');
    expect(monTiffin.foodIds).toContain('staple_lemon_juice');

    const monDinner = monday.meals.find((m) => m.mealType === 'DINNER')!;
    expect(monDinner.foodIds).toContain('mon_kaju_curry');
    expect(monDinner.foodIds).toContain('mon_methi_aloo');
    expect(monDinner.foodIds).toContain('wed_rasgulla');

    // Tuesday
    const tuesday = WEEKLY_HOSTEL_MENU.find((d) => d.day === 'TUESDAY')!;
    const tueBreakfast = tuesday.meals.find((m) => m.mealType === 'BREAKFAST')!;
    expect(tueBreakfast.foodIds).toContain('wed_idli');
    expect(tueBreakfast.foodIds).toContain('wed_vada');
    expect(tueBreakfast.foodIds).toContain('wed_muesli');

    const tueLunch = tuesday.meals.find((m) => m.mealType === 'LUNCH')!;
    expect(tueLunch.foodIds).toContain('wed_karela_fry');
    expect(tueLunch.foodIds).toContain('sun_kala_chana');
    expect(tueLunch.foodIds).toContain('sat_veg_biryani');

    const tueTiffin = tuesday.meals.find((m) => m.mealType === 'TIFFIN')!;
    expect(tueTiffin.foodIds).toContain('tue_samosa');
    expect(tueTiffin.foodIds).toContain('side_tomato_ketchup');

    const tueDinner = tuesday.meals.find((m) => m.mealType === 'DINNER')!;
    expect(tueDinner.foodIds).toContain('tue_rajma');
    expect(tueDinner.foodIds).toContain('sat_cabbage_dry');
    expect(tueDinner.foodIds).toContain('thu_kalakand');

    // Wednesday
    const wednesday = WEEKLY_HOSTEL_MENU.find((d) => d.day === 'WEDNESDAY')!;
    const wedBreakfast = wednesday.meals.find((m) => m.mealType === 'BREAKFAST')!;
    expect(wedBreakfast.foodIds).toContain('wed_methi_thepla');
    expect(wedBreakfast.foodIds).toContain('wed_tomato_chutney');
    expect(wedBreakfast.foodIds).toContain('tue_matki_sprouts');

    const wedLunch = wednesday.meals.find((m) => m.mealType === 'LUNCH')!;
    expect(wedLunch.foodIds).toContain('fri_chole_bhature');
    expect(wedLunch.foodIds).toContain('fri_chana_dal');
    expect(wedLunch.foodIds).toContain('fri_lassi');

    const wedTiffin = wednesday.meals.find((m) => m.mealType === 'TIFFIN')!;
    expect(wedTiffin.foodIds).toContain('fri_pani_puri');
    expect(wedTiffin.foodIds).toContain('thu_chocolate_milkshake');

    const wedDinner = wednesday.meals.find((m) => m.mealType === 'DINNER')!;
    expect(wedDinner.foodIds).toContain('fri_palak_paneer');
    expect(wedDinner.foodIds).toContain('wed_chicken_biryani');
    expect(wedDinner.foodIds).toContain('fri_fruit_custard');

    // Thursday
    const thursday = WEEKLY_HOSTEL_MENU.find((d) => d.day === 'THURSDAY')!;
    const thuBreakfast = thursday.meals.find((m) => m.mealType === 'BREAKFAST')!;
    expect(thuBreakfast.foodIds).toContain('thu_rava_upma');
    expect(thuBreakfast.foodIds).toContain('fri_sheera');
    expect(thuBreakfast.foodIds).toContain('staple_moong_sprouts');

    const thuLunch = thursday.meals.find((m) => m.mealType === 'LUNCH')!;
    expect(thuLunch.foodIds).toContain('thu_kadhi_pakoda');
    expect(thuLunch.foodIds).toContain('thu_chowli');
    expect(thuLunch.foodIds).toContain('thu_dal_makhani');

    const thuTiffin = thursday.meals.find((m) => m.mealType === 'TIFFIN')!;
    expect(thuTiffin.foodIds).toContain('thu_veg_maggi');
    expect(thuTiffin.foodIds).toContain('staple_lemon_juice');

    const thuDinner = thursday.meals.find((m) => m.mealType === 'DINNER')!;
    expect(thuDinner.foodIds).toContain('thu_mushroom_babycorn');
    expect(thuDinner.foodIds).toContain('tue_jeera_aloo');
    expect(thuDinner.foodIds).toContain('thu_jalebi');

    // Friday
    const friday = WEEKLY_HOSTEL_MENU.find((d) => d.day === 'FRIDAY')!;
    const friBreakfast = friday.meals.find((m) => m.mealType === 'BREAKFAST')!;
    expect(friBreakfast.foodIds).toContain('sun_aalu_paratha');
    expect(friBreakfast.foodIds).toContain('tue_paneer_bhurji');
    expect(friBreakfast.foodIds).toContain('tue_matki_sprouts');

    const friLunch = friday.meals.find((m) => m.mealType === 'LUNCH')!;
    expect(friLunch.foodIds).toContain('mon_bhindi_fry');
    expect(friLunch.foodIds).toContain('fri_sev_bhaji');
    expect(friLunch.foodIds).toContain('fri_masala_rice');
    expect(friLunch.foodIds).toContain('fri_rose_milkshake');

    const friTiffin = friday.meals.find((m) => m.mealType === 'TIFFIN')!;
    expect(friTiffin.foodIds).toContain('wed_chole_kulche');
    expect(friTiffin.foodIds).toContain('wed_cold_coffee');

    const friDinner = friday.meals.find((m) => m.mealType === 'DINNER')!;
    expect(friDinner.foodIds).toContain('wed_shahi_paneer_red');
    expect(friDinner.foodIds).toContain('fri_chicken_curry');
    expect(friDinner.foodIds).toContain('fri_rice_kheer');

    // Saturday
    const saturday = WEEKLY_HOSTEL_MENU.find((d) => d.day === 'SATURDAY')!;
    const satBreakfast = saturday.meals.find((m) => m.mealType === 'BREAKFAST')!;
    expect(satBreakfast.foodIds).toContain('sat_puri_bhaji');
    expect(satBreakfast.foodIds).toContain('sun_egg_bhurji');
    expect(satBreakfast.foodIds).toContain('mon_boiled_chana');

    const satLunch = saturday.meals.find((m) => m.mealType === 'LUNCH')!;
    expect(satLunch.foodIds).toContain('sat_aloo_gobi');
    expect(satLunch.foodIds).toContain('sat_stuffed_tomato_curry');
    expect(satLunch.foodIds).toContain('wed_curd_rice');

    const satTiffin = saturday.meals.find((m) => m.mealType === 'TIFFIN')!;
    expect(satTiffin.foodIds).toContain('sat_veg_burger');
    expect(satTiffin.foodIds).toContain('staple_peanut_butter');

    const satDinner = saturday.meals.find((m) => m.mealType === 'DINNER')!;
    expect(satDinner.foodIds).toContain('sat_methi_malai_matar');
    expect(satDinner.foodIds).toContain('thu_soya_chilly');
    expect(satDinner.foodIds).toContain('mon_gulab_jamun');

    // Sunday
    const sunday = WEEKLY_HOSTEL_MENU.find((d) => d.day === 'SUNDAY')!;
    const sunBreakfast = sunday.meals.find((m) => m.mealType === 'BREAKFAST')!;
    expect(sunBreakfast.foodIds).toContain('thu_masala_dosa');
    expect(sunBreakfast.foodIds).toContain('thu_uttapam');

    const sunLunch = sunday.meals.find((m) => m.mealType === 'LUNCH')!;
    expect(sunLunch.foodIds).toContain('sun_aloo_bhandara');
    expect(sunLunch.foodIds).toContain('sun_baigan_bharta');
    expect(sunLunch.foodIds).toContain('tue_methi_puri');

    const sunTiffin = sunday.meals.find((m) => m.mealType === 'TIFFIN')!;
    expect(sunTiffin.foodIds).toContain('sun_dahi_papadi_chaat');
    expect(sunTiffin.foodIds).toContain('tue_kokam_sharbat');

    const sunDinner = sunday.meals.find((m) => m.mealType === 'DINNER')!;
    expect(sunDinner.foodIds).toContain('mon_chole_amritsari');
    expect(sunDinner.foodIds).toContain('sun_egg_curry');
    expect(sunDinner.foodIds).toContain('sun_ice_cream');
  });

  it('includes the disclaimer note', () => {
    expect(HOSTEL_MENU_DISCLAIMER).toContain('Slight change may occur');
  });
});
