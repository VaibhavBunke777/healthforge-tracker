import { FoodItem, MealType, ServingUnit, MacroNutrients, MicroNutrients, MealTemplateItem } from '../types/nutrition';
import { ServingCalibration } from '../types/goals';
import { WEEKLY_HOSTEL_MENU, HostelMealPlan } from '../data/hostelMenu';
import {
  calculateFoodNutrition,
  calculateGramsForUnit,
  aggregateNutrition,
  getProteinDensity,
} from './nutritionMath';

export type PlateArchetype =
  | 'PROTEIN_MAX'
  | 'BALANCED_THALI'
  | 'LEAN_RECOMP'
  | 'QUICK_TOPUP'
  | 'HIGH_ENERGY';

export interface SmartPlateComboItem {
  food: FoodItem;
  quantity: number;
  unit: ServingUnit;
  grams: number;
  nutrition: MacroNutrients & MicroNutrients;
  role: 'Protein Anchor' | 'Dal / Gravy' | 'Smart Carb' | 'Fiber & Side' | 'Booster';
}

export interface SmartPlateCombo {
  id: string;
  name: string;
  subtitle: string;
  archetype: PlateArchetype;
  mealType: MealType;
  items: SmartPlateComboItem[];
  totalNutrition: MacroNutrients & MicroNutrients;
  proteinDensity: number; // g protein per 100 kcal
  matchScore: number;     // 0 - 100
  calorieDelta: number;   // totalCalories - targetCalories
  proteinDelta: number;   // totalProtein - targetProtein
  tags: string[];
  whyItWorks: string;
}

export interface PlateSolverParams {
  allFoods: FoodItem[];
  dayOfWeek: string; // e.g. 'MONDAY'
  mealType: MealType;
  targetCalories?: number;
  targetProtein?: number;
  dietFilter: 'ALL' | 'VEG' | 'EGG' | 'NON-VEG';
  includeStaples?: boolean;
  calibration?: ServingCalibration;
  avoidOilyMaidaSweet?: boolean; // Avoid oily, maida, and sweet foods for health
}

/**
 * Permissible plain mess staples served daily at the hostel counter.
 * NOTE: Smart Meal Combos now strictly only pick items present on that specific meal's menu.
 */
export const HOSTEL_STAPLE_IDS: string[] = [];

export const MAX_MEAL_CALORIE_BARRIER = 800;

/**
 * Filter to exclude whey protein completely from Smart Meal Combos.
 */
export function isWheyFood(food: FoodItem): boolean {
  const idLower = food.id.toLowerCase();
  const nameLower = food.name.toLowerCase();
  return (
    idLower.includes('whey') ||
    nameLower.includes('whey') ||
    (food.aliases && food.aliases.some((a) => a.toLowerCase().includes('whey'))) ||
    false
  );
}

/**
 * Identifies deep-fried, shallow-fried, pan-fried, or high-oil/fat foods in the mess menu.
 * Specifically flags:
 * - Oily flatbreads: Theplas, Puris, Parathas, Dosas, Uttapams, Vadas.
 * - Deep-fried snacks: Samosa, Bread Pakoda, Pani Puri, Burger, Maggi, Chole Bhature, Chole Kulche, Dahi Papdi Chaat, Fryums, Papad.
 * - Fried vegetables & gravies: French fries, Karela fry, Bhindi fry, Kadhi pakoda, Sev bhaji, Boondi raita.
 * - High saturated fat items: Butter pats, buttered rotis, heavy cream/malai gravies, kaju curry, fried/scrambled eggs in oil.
 */
export function isOilyFood(food: FoodItem): boolean {
  const id = food.id;
  return (
    // Deep-fried & Shallow-fried Indian Flatbreads & Snacks
    id === 'wed_methi_thepla' ||
    id === 'sun_aalu_paratha' ||
    id === 'sat_puri_bhaji' ||
    id === 'tue_methi_puri' ||
    id === 'wed_vada' ||
    id === 'thu_masala_dosa' ||
    id === 'thu_uttapam' ||
    id === 'mon_poha_sev' ||
    id === 'fri_chole_bhature' ||
    id === 'tue_samosa' ||
    id === 'mon_bread_pakoda' ||
    id === 'fri_pani_puri' ||
    id === 'sat_veg_burger' ||
    id === 'wed_chole_kulche' ||
    id === 'sun_dahi_papadi_chaat' ||
    id === 'thu_veg_maggi' ||
    // Fried Veggies, Sev, Pakodas & Fries
    id === 'mon_french_fry' ||
    id === 'wed_karela_fry' ||
    id === 'mon_bhindi_fry' ||
    id === 'thu_kadhi_pakoda' ||
    id === 'fri_sev_bhaji' ||
    id === 'sun_boondi_raita' ||
    // Deep-fried papad, fryums & butter fats
    id === 'staple_fryums' ||
    id === 'staple_udad_papad' ||
    id === 'side_butter_pat' ||
    id === 'staple_roti_butter' ||
    // Heavy Cream / Butter Dals & Curries
    id === 'thu_dal_makhani' ||
    id === 'sat_methi_malai_matar' ||
    id === 'mon_kaju_curry' ||
    // Oily / Fried Egg Preparations
    id === 'sun_egg_bhurji' ||
    id === 'staple_omelette' ||
    id === 'staple_omelette_single'
  );
}

/**
 * Identifies foods made with refined wheat flour (maida) or commercial white bread.
 */
export function isMaidaFood(food: FoodItem): boolean {
  const id = food.id;
  return (
    id === 'fri_chole_bhature' ||
    id === 'tue_samosa' ||
    id === 'wed_chole_kulche' ||
    id === 'sat_veg_burger' ||
    id === 'thu_veg_maggi' ||
    id === 'sun_dahi_papadi_chaat' ||
    id === 'fri_pani_puri' ||
    id === 'mon_bread_pakoda' ||
    id === 'staple_bread_peanut_butter' ||
    id === 'staple_bread_butter' ||
    id === 'staple_bread_jam' ||
    id === 'staple_bread_nutella'
  );
}

/**
 * Identifies foods with added refined sugar or heavy sweets.
 */
export function isSweetFood(food: FoodItem): boolean {
  const id = food.id;
  return (
    id === 'thu_jalebi' ||
    id === 'mon_gulab_jamun' ||
    id === 'sat_ras_malai' ||
    id === 'sun_ice_cream' ||
    id === 'sun_chocobar' ||
    id === 'fri_rice_kheer' ||
    id === 'thu_kalakand' ||
    id === 'tue_cham_cham' ||
    id === 'wed_rasgulla' ||
    id === 'sat_besan_barfi' ||
    id === 'thu_balu_shahi' ||
    id === 'fri_fruit_custard' ||
    id === 'fri_sheera' ||
    id === 'fri_rose_milkshake' ||
    id === 'thu_chocolate_milkshake' ||
    id === 'wed_cold_coffee' ||
    id === 'staple_rasana' ||
    id === 'fri_banana_milkshake' ||
    id === 'bev_bournvita_milk' ||
    id === 'fri_lassi' ||
    id === 'staple_chocos' ||
    id === 'staple_bread_jam' ||
    id === 'staple_bread_nutella'
  );
}

/**
 * Filter out empty-calorie butter pats, fryums, and sugary dinner desserts from the optimized meal.
 */
function isDisallowedJunkOrDessert(
  food: FoodItem,
  mealType: MealType,
  avoidOilyMaidaSweet = true
): boolean {
  const id = food.id;

  // Butter pats, buttered rotis, deep fried fryums & papad (excess saturated fat)
  if (
    id === 'side_butter_pat' ||
    id === 'staple_roti_butter' ||
    id === 'staple_fryums' ||
    id === 'staple_udad_papad'
  ) {
    return true;
  }

  // All sweets & desserts are strictly excluded for clean eating & macro optimization
  if (isSweetFood(food)) return true;

  // If avoiding oily, maida & sweet food:
  if (avoidOilyMaidaSweet) {
    if (isMaidaFood(food)) return true;
    if (isOilyFood(food)) return true;
  }

  return false;
}

function isDietAllowed(food: FoodItem, dietFilter: 'ALL' | 'VEG' | 'EGG' | 'NON-VEG'): boolean {
  if (dietFilter === 'VEG') return food.dietType === 'VEG';
  if (dietFilter === 'EGG') return food.dietType === 'VEG' || food.dietType === 'EGG';
  return true;
}

export function buildComboItem(
  food: FoodItem,
  quantity: number,
  unit: ServingUnit = food.defaultServing.unit,
  role: SmartPlateComboItem['role'] = 'Smart Carb',
  calibration?: ServingCalibration
): SmartPlateComboItem {
  const cleanQty = Math.max(0.25, Number(quantity.toFixed(2)));
  const grams = Math.round(calculateGramsForUnit(food, unit, cleanQty, calibration));
  const nutrition = calculateFoodNutrition(food, cleanQty, unit, 'Normal', undefined, calibration);
  return {
    food,
    quantity: cleanQty,
    unit,
    grams,
    nutrition,
    role,
  };
}

export function computeMatchScore(
  totalCalories: number,
  totalProtein: number,
  targetCalories: number,
  targetProtein: number
): number {
  const safeCalTarget = Math.min(MAX_MEAL_CALORIE_BARRIER, Math.max(150, targetCalories));
  const safeProtTarget = Math.max(10, targetProtein);

  // Severe penalty if calories exceed 800 kcal barrier
  const overBarrierPenalty = totalCalories > MAX_MEAL_CALORIE_BARRIER ? 50 : 0;

  const calErrorRatio = Math.abs(totalCalories - safeCalTarget) / safeCalTarget;
  const protErrorRatio =
    totalProtein >= safeProtTarget
      ? Math.min(0.2, (totalProtein - safeProtTarget) / (safeProtTarget * 2))
      : (safeProtTarget - totalProtein) / safeProtTarget;

  // Protein match weighted 65%, calorie match weighted 35%
  const protPenalty = protErrorRatio * 65;
  const calPenalty = calErrorRatio * 35;
  const rawScore = Math.round(100 - protPenalty - calPenalty - overBarrierPenalty);
  return Math.max(15, Math.min(99, rawScore));
}

export function recalculateCombo(
  combo: SmartPlateCombo,
  targetCalories: number,
  targetProtein: number,
  calibration?: ServingCalibration
): SmartPlateCombo {
  const updatedItems = combo.items.map((it) =>
    buildComboItem(it.food, it.quantity, it.unit, it.role, calibration)
  );

  const totalNutrition = aggregateNutrition(
    updatedItems.map((it, idx) => ({
      id: `cb_${idx}`,
      foodId: it.food.id,
      foodName: it.food.name,
      dietType: it.food.dietType,
      mealType: combo.mealType,
      quantity: it.quantity,
      unit: it.unit,
      grams: it.grams,
      nutrition: it.nutrition,
      loggedAt: '12:00',
    }))
  );

  const proteinDensity = getProteinDensity(totalNutrition.protein, totalNutrition.calories);
  const matchScore = computeMatchScore(
    totalNutrition.calories,
    totalNutrition.protein,
    targetCalories,
    targetProtein
  );

  return {
    ...combo,
    items: updatedItems,
    totalNutrition,
    proteinDensity,
    matchScore,
    calorieDelta: Math.round(totalNutrition.calories - targetCalories),
    proteinDelta: Number((totalNutrition.protein - targetProtein).toFixed(1)),
  };
}

/**
 * Calculates current aggregate nutrition for a list of combo items.
 */
function getItemsTotals(items: SmartPlateComboItem[], calibration?: ServingCalibration) {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  let fiber = 0;

  for (const it of items) {
    const nut = calculateFoodNutrition(it.food, it.quantity, it.unit, 'Normal', undefined, calibration);
    calories += nut.calories;
    protein += nut.protein;
    carbs += nut.carbs;
    fat += nut.fat;
    fiber += nut.fiber;
  }

  return {
    calories: Math.round(calories),
    protein: Number(protein.toFixed(1)),
    carbs: Number(carbs.toFixed(1)),
    fat: Number(fat.toFixed(1)),
    fiber: Number(fiber.toFixed(1)),
  };
}

/**
 * Builds the single ultra-optimized meal tailored strictly to the hostel menu of that day & time.
 * - Only uses dishes served on that meal's menu (foodIds + sidesFoodIds).
 * - Boiled eggs only when scheduled on breakfast.
 * - Roti & Rice only in lunch and dinner.
 * - Tiffin has snacks + drinks / toast (no roti, no rice, no eggs).
 * - Maximizes protein, minimizes carbs, fats & calories.
 * - Hard barrier of <= 800 kcal.
 * - Excludes whey completely.
 */
function buildUltraOptimizedMeal(params: {
  mealPlan: HostelMealPlan;
  dayOfWeek: string;
  mealType: MealType;
  allowedFoods: FoodItem[];
  dietFilter: 'ALL' | 'VEG' | 'EGG' | 'NON-VEG';
  includeStaples: boolean;
  targetCalories: number;
  targetProtein: number;
  calibration?: ServingCalibration;
  avoidOilyMaidaSweet?: boolean;
}): SmartPlateCombo {
  const {
    mealPlan,
    dayOfWeek,
    mealType,
    allowedFoods,
    dietFilter,
    targetCalories,
    targetProtein,
    calibration,
    avoidOilyMaidaSweet = true,
  } = params;

  // STRICT REQUIREMENT: Only look on the menu of that meal of that particular day!
  const menuFoodIds = new Set<string>([
    ...(mealPlan?.foodIds || []),
    ...(mealPlan?.sidesFoodIds || []),
  ]);

  // Clean pool strictly from that meal's menu, excluding whey and excess junk/dessert
  const pool = allowedFoods.filter(
    (f) =>
      menuFoodIds.has(f.id) &&
      !isWheyFood(f) &&
      !isDisallowedJunkOrDessert(f, mealType, avoidOilyMaidaSweet)
  );

  const getFood = (id: string): FoodItem | undefined => pool.find((f) => f.id === id);

  const draftItems: SmartPlateComboItem[] = [];

  const addItem = (
    food: FoodItem | undefined,
    quantity: number,
    role: SmartPlateComboItem['role'],
    unit?: ServingUnit
  ) => {
    if (!food) return;
    if (draftItems.some((it) => it.food.id === food.id)) return;
    draftItems.push(
      buildComboItem(food, quantity, unit || food.defaultServing.unit, role, calibration)
    );
  };

  const canEatNonVeg = dietFilter === 'ALL' || dietFilter === 'NON-VEG';
  const canEatEgg = dietFilter === 'ALL' || dietFilter === 'NON-VEG' || dietFilter === 'EGG';

  if (mealType === 'BREAKFAST') {
    // =========================================================================
    // BREAKFAST: Boiled eggs / Egg whites / Omelette ONLY if scheduled.
    // Clean fuel: Avoids deep-fried puris, sugary halwa & cereals.
    // =========================================================================

    // 1. Egg protein (if allowed & scheduled)
    if (canEatEgg) {
      if (getFood('staple_egg_white')) {
        // Pristine, 0-oil, 0-fat bioavailable protein
        addItem(getFood('staple_egg_white'), 4, 'Protein Anchor', 'egg_white');
        if (getFood('staple_boiled_egg_whole') && !avoidOilyMaidaSweet) {
          addItem(getFood('staple_boiled_egg_whole'), 1, 'Protein Anchor', 'egg');
        }
      } else if (getFood('staple_boiled_egg_whole')) {
        addItem(getFood('staple_boiled_egg_whole'), 2, 'Protein Anchor', 'egg');
      } else if (!avoidOilyMaidaSweet && getFood('staple_omelette')) {
        addItem(getFood('staple_omelette'), 1, 'Protein Anchor');
      } else if (!avoidOilyMaidaSweet && getFood('staple_omelette_single')) {
        addItem(getFood('staple_omelette_single'), 1, 'Protein Anchor');
      } else if (!avoidOilyMaidaSweet && getFood('sun_egg_bhurji')) {
        addItem(getFood('sun_egg_bhurji'), 1, 'Protein Anchor');
      }
    }

    // 2. Veg protein anchors (Sprouts & Boiled Chana on Mon/Wed/Thu/Fri/Sat)
    if (getFood('mon_boiled_chana')) {
      // 100% Boiled whole black chickpeas: 0 oil, 0 fat, massive protein & fiber!
      const qty = draftItems.length === 0 ? 2 : 1;
      const role = draftItems.length === 0 ? 'Protein Anchor' : 'Booster';
      addItem(getFood('mon_boiled_chana'), qty, role);
    } else if (getFood('tue_matki_sprouts')) {
      // 100% Sprouted whole matki beans: 0 oil, 0 fat!
      const qty = draftItems.length === 0 ? 2 : 1;
      const role = draftItems.length === 0 ? 'Protein Anchor' : 'Booster';
      addItem(getFood('tue_matki_sprouts'), qty, role);
    } else if (getFood('staple_moong_sprouts')) {
      // 100% Sprouted whole green moong: 0 oil, 0 fat!
      const qty = draftItems.length === 0 ? 2 : 1;
      const role = draftItems.length === 0 ? 'Protein Anchor' : 'Booster';
      addItem(getFood('staple_moong_sprouts'), qty, role);
    } else if (!avoidOilyMaidaSweet && getFood('tue_paneer_bhurji')) {
      addItem(getFood('tue_paneer_bhurji'), 1, 'Protein Anchor');
    } else if (!avoidOilyMaidaSweet && getFood('mon_chana_curry')) {
      addItem(getFood('mon_chana_curry'), 1, 'Booster');
    }

    // 3. Breakfast Carb (Clean whole foods: steamed idli, boiled sweet corn, muesli, fresh banana)
    // Strictly skips oily theplas, puris, parathas, dosas, uttapams, vadas, and fried sev.
    const breakfastCarbIds = avoidOilyMaidaSweet
      ? [
          'wed_idli',
          'staple_sweet_corn',
          'wed_muesli',
          'staple_banana',
          'staple_cornflakes',
        ]
      : [
          'mon_poha_sev',
          'wed_idli',
          'wed_methi_thepla',
          'thu_rava_upma',
          'sun_aalu_paratha',
          'sat_puri_bhaji',
          'thu_masala_dosa',
          'thu_uttapam',
          'wed_vada',
          'staple_sweet_corn',
          'wed_muesli',
          'staple_banana',
        ];

    let carbAdded = false;
    for (const carbId of breakfastCarbIds) {
      const f = getFood(carbId);
      if (f) {
        const qty = carbId === 'wed_idli' ? 2 : 1;
        addItem(f, qty, 'Smart Carb');
        carbAdded = true;
        break;
      }
    }
    if (!carbAdded) {
      const fallbackCarb = pool.find((f) => f.category === 'Breakfast' || f.category === 'Fruit');
      if (fallbackCarb) addItem(fallbackCarb, 1, 'Smart Carb');
    }

    // 4. Beverage / Booster (Untoned normal milk for natural liquid protein & calcium, or sambar)
    if (getFood('staple_sambar')) {
      addItem(getFood('staple_sambar'), 1, 'Dal / Gravy', 'bowl');
    }
    if (getFood('staple_milk_untoned')) {
      addItem(getFood('staple_milk_untoned'), 1, 'Booster', 'glass');
    } else if (getFood('staple_milk')) {
      addItem(getFood('staple_milk'), 1, 'Booster', 'glass');
    } else if (getFood('staple_banana') && !draftItems.some((it) => it.food.id === 'staple_banana')) {
      addItem(getFood('staple_banana'), 1, 'Smart Carb');
    } else if (getFood('bev_tea_chai')) {
      addItem(getFood('bev_tea_chai'), 1, 'Booster', 'cup');
    }

  } else if (mealType === 'LUNCH') {
    // =========================================================================
    // LUNCH: Sabzis, Dals, Dairy, Dry Atta Phulka, Salads.
    // Clean fuel: 100% whole wheat dry roti (0 oil), zero bhature/puris/fries, zero sugary drinks.
    // =========================================================================

    // 1. Protein Sabzi / Legume
    const lunchProteinIds = avoidOilyMaidaSweet
      ? [
          'sun_kala_chana',
          'thu_chowli',
          'mon_paneer_matar',
          'sat_stuffed_tomato_curry',
          'sun_baigan_bharta',
          'sat_aloo_gobi',
          'sun_aloo_bhandara',
        ]
      : [
          'mon_paneer_matar',
          'sun_kala_chana',
          'fri_chole_bhature',
          'thu_chowli',
          'fri_sev_bhaji',
          'sat_stuffed_tomato_curry',
          'sun_baigan_bharta',
          'sat_aloo_gobi',
          'sun_aloo_bhandara',
          'mon_french_fry',
          'wed_karela_fry',
        ];

    for (const pId of lunchProteinIds) {
      const f = getFood(pId);
      if (f) {
        addItem(f, 1.5, 'Protein Anchor', f.defaultServing.unit);
        break;
      }
    }

    // 2. Dal / Legume Gravy
    const lunchDalIds = [
      'mon_dal_tadka',
      'sat_dal_fry',
      'fri_chana_dal',
      'thu_dal_makhani',
      'tue_dal_kolhapuri',
      'thu_kadhi_pakoda',
    ];
    for (const dId of lunchDalIds) {
      const f = getFood(dId);
      if (f && !draftItems.some((it) => it.food.id === f.id)) {
        // If no sabzi was selected (e.g. Wednesday Lunch where chole bhature is excluded in clean mode),
        // scale Chana Dal to 2 bowls as the primary clean legume Protein Anchor!
        const qty = draftItems.length === 0 ? 2 : 1;
        const role = draftItems.length === 0 ? 'Protein Anchor' : 'Dal / Gravy';
        addItem(f, qty, role, f.defaultServing.unit);
        break;
      }
    }

    // 3. Dairy Booster (Savory chaas / unsweetened curd - zero added sugar, minimal fat!)
    if (getFood('mon_buttermilk')) {
      addItem(getFood('mon_buttermilk'), 1, 'Booster', 'glass');
    } else if (getFood('staple_curd')) {
      addItem(getFood('staple_curd'), 1, 'Booster', 'bowl');
    } else if (!avoidOilyMaidaSweet && getFood('fri_lassi')) {
      addItem(getFood('fri_lassi'), 1, 'Booster', 'glass');
    } else if (!avoidOilyMaidaSweet && getFood('sun_boondi_raita')) {
      addItem(getFood('sun_boondi_raita'), 1, 'Booster', 'bowl');
    }

    // 4. Minimal Clean Carb: 1 Dry Whole-Wheat Atta Phulka (Zero maida, zero oil!)
    if (getFood('staple_roti_plain')) {
      addItem(getFood('staple_roti_plain'), 1, 'Smart Carb', 'roti');
    } else {
      const riceFood = pool.find((f) => f.category === 'Rice' || f.id.includes('rice') || f.id.includes('biryani'));
      if (riceFood) addItem(riceFood, 1, 'Smart Carb');
    }

    // 5. Raw Fiber Salad (0 fat, ~15 kcal)
    const saladFood = pool.find((f) => f.category === 'Salad/Side' && !f.id.includes('pickle') && !f.id.includes('butter'));
    if (saladFood) {
      addItem(saladFood, 1, 'Fiber & Side');
    }

  } else if (mealType === 'TIFFIN') {
    // =========================================================================
    // TIFFIN: 5:00 PM Refreshment & Clean Fasting Protocol vs Cheat Snack.
    // Clean mode: Zero maida, zero deep-fry, zero white bread. Fresh Nimbu Pani /
    // tea/coffee + cucumber slices.
    // Standard mode: Allows scheduled snack and bread.
    // =========================================================================

    if (avoidOilyMaidaSweet) {
      // 1. Clean Refreshment / Beverage from mess menu
      if (getFood('staple_lemon_juice')) {
        addItem(getFood('staple_lemon_juice'), 1, 'Booster', 'glass');
      } else if (getFood('bev_tea_chai')) {
        addItem(getFood('bev_tea_chai'), 1, 'Booster', 'cup');
      } else if (getFood('bev_coffee')) {
        addItem(getFood('bev_coffee'), 1, 'Booster', 'cup');
      }

      // 2. Fresh Raw Fiber / Chutney
      if (getFood('side_cucumber_salad')) {
        addItem(getFood('side_cucumber_salad'), 1, 'Fiber & Side');
      } else if (getFood('side_green_chutney')) {
        addItem(getFood('side_green_chutney'), 1, 'Booster');
      }
    } else {
      // Standard / Social Cheat Mode: Allows scheduled snack and bread
      if (getFood('staple_bread_peanut_butter')) {
        addItem(getFood('staple_bread_peanut_butter'), 1, 'Protein Anchor', 'serving');
      }

      if (getFood('side_cucumber_salad')) {
        addItem(getFood('side_cucumber_salad'), 1, 'Fiber & Side');
      }
      if (getFood('staple_lemon_juice')) {
        addItem(getFood('staple_lemon_juice'), 1, 'Booster', 'glass');
      } else if (getFood('side_green_chutney')) {
        addItem(getFood('side_green_chutney'), 1, 'Booster');
      } else if (getFood('bev_tea_chai')) {
        addItem(getFood('bev_tea_chai'), 1, 'Booster', 'cup');
      } else if (getFood('bev_coffee')) {
        addItem(getFood('bev_coffee'), 1, 'Booster', 'cup');
      }

      const tiffinSnackIds = [
        'wed_chole_kulche',
        'sat_veg_burger',
        'sun_dahi_papadi_chaat',
        'thu_veg_maggi',
        'fri_pani_puri',
        'tue_samosa',
        'mon_bread_pakoda',
      ];
      for (const sId of tiffinSnackIds) {
        const f = getFood(sId);
        if (f) {
          addItem(f, 1, 'Smart Carb', f.defaultServing.unit);
          break;
        }
      }
    }

  } else {
    // =========================================================================
    // DINNER: Entrees, Gravies, Dry Atta Phulka, Salads.
    // Clean fuel: 100% whole-wheat roti, zero desserts, zero butter pats.
    // =========================================================================

    // 1. Main Protein Anchor
    if (canEatNonVeg && getFood('wed_chicken_biryani')) {
      // Wednesday Dinner Non-Veg: Chicken Biryani
      addItem(getFood('wed_chicken_biryani'), 1, 'Protein Anchor', 'plate');
      if (getFood('staple_veg_raita')) {
        addItem(getFood('staple_veg_raita'), 1, 'Dal / Gravy', 'bowl');
      }
    } else if (canEatNonVeg && getFood('fri_chicken_curry')) {
      // Friday Dinner Non-Veg: Chicken Curry
      addItem(getFood('fri_chicken_curry'), 1.5, 'Protein Anchor', 'ladle');
    } else if (canEatEgg && getFood('sun_egg_curry')) {
      // Sunday Dinner Egg option: Egg Curry
      addItem(getFood('sun_egg_curry'), 1.5, 'Protein Anchor', 'ladle');
    } else {
      // Veg protein anchors
      const vegDinnerAnchorIds = [
        'thu_soya_chilly', // Saturday: Soya Chilly (Huge clean protein!)
        'fri_palak_paneer', // Wednesday: Palak Paneer
        'wed_shahi_paneer_red', // Friday: Shahi Paneer
        'mon_chole_amritsari', // Sunday: Chole Amritsari
        'tue_rajma', // Tuesday: Rajma Masala
        'thu_akha_masoor', // Thursday: Akha Masoor Dal
        'mon_kaju_curry', // Monday: Kaju Curry
        'mon_dal_lasooni',
      ];
      for (const vId of vegDinnerAnchorIds) {
        const f = getFood(vId);
        if (f) {
          addItem(f, 1.5, 'Protein Anchor', f.defaultServing.unit);
          break;
        }
      }
    }

    // 2. Dal or Complementary Gravy
    const dinnerDalIds = [
      'mon_dal_tadka',
      'tue_dal_kolhapuri',
      'staple_mix_dal',
      'mon_dal_lasooni',
      'staple_veg_raita',
      'thu_mushroom_babycorn',
      'sat_methi_malai_matar',
      'mon_methi_aloo',
      'sat_cabbage_dry',
      'tue_jeera_aloo',
    ];
    for (const dId of dinnerDalIds) {
      const f = getFood(dId);
      if (f && !draftItems.some((it) => it.food.id === f.id)) {
        addItem(f, 1, 'Dal / Gravy', f.defaultServing.unit);
        break;
      }
    }

    // 3. Minimal Clean Carb: 1 Dry Atta Phulka (if biryani wasn't the main)
    if (!draftItems.some((it) => it.food.id === 'wed_chicken_biryani')) {
      if (getFood('staple_roti_plain')) {
        addItem(getFood('staple_roti_plain'), 1, 'Smart Carb', 'roti');
      } else {
        const riceFood = pool.find((f) => f.category === 'Rice' || f.id.includes('rice'));
        if (riceFood) addItem(riceFood, 1, 'Smart Carb');
      }
    }

    // 4. Raw Salad Fiber
    const saladFood = pool.find((f) => f.category === 'Salad/Side' && !f.id.includes('pickle') && !f.id.includes('butter'));
    if (saladFood) {
      addItem(saladFood, 1, 'Fiber & Side');
    }
  }

  // Safety fallback: Ensure at least 2 items from that meal's pool
  if (draftItems.length < 2) {
    const sortedPool = [...pool].sort(
      (a, b) =>
        b.per100g.protein / Math.max(1, b.per100g.calories) -
        a.per100g.protein / Math.max(1, a.per100g.calories)
    );
    for (const f of sortedPool) {
      if (!draftItems.some((it) => it.food.id === f.id)) {
        addItem(f, 1, 'Booster');
        if (draftItems.length >= 2) break;
      }
    }
  }

  // =========================================================================
  // CRAZY OPTIMIZATION ENGINE: Maximize Protein, Minimize Carbs/Fat/Calories,
  // with a FIXED BARRIER of <= 800 kcal.
  // =========================================================================
  let tunedItems = draftItems.map((it) => ({ ...it }));

  // Step 1: Enforce Strict <= 800 Calories Barrier
  for (let iter = 0; iter < 15; iter++) {
    const { calories } = getItemsTotals(tunedItems, calibration);
    if (calories <= MAX_MEAL_CALORIE_BARRIER) break;

    // 1. Remove redundant carb if another carb already exists (e.g. roti if bhature or biryani is present)
    const hasBhatureOrBiryani = tunedItems.some(
      (it) => it.food.id === 'fri_chole_bhature' || it.food.id === 'wed_chicken_biryani'
    );
    if (hasBhatureOrBiryani) {
      const rotiIdx = tunedItems.findIndex((it) => it.food.id === 'staple_roti_plain');
      if (rotiIdx !== -1) {
        tunedItems.splice(rotiIdx, 1);
        continue;
      }
    }

    // 2. Reduce or remove sweet booster / calorie-heavy drink if pushing over 800
    const drinkIdx = tunedItems.findIndex(
      (it) =>
        it.role === 'Booster' &&
        (it.food.id === 'fri_lassi' || it.food.id.includes('milk') || it.food.id.includes('juice'))
    );
    if (drinkIdx !== -1) {
      if (tunedItems[drinkIdx].quantity > 0.5) {
        const cur = tunedItems[drinkIdx];
        tunedItems[drinkIdx] = buildComboItem(cur.food, 0.5, cur.unit, cur.role, calibration);
      } else {
        tunedItems.splice(drinkIdx, 1);
      }
      continue;
    }

    // 3. Reduce carb portion down to 0.5
    const carbIdx = tunedItems.findIndex((it) => it.role === 'Smart Carb');
    if (carbIdx !== -1 && tunedItems[carbIdx].quantity > 0.5) {
      const cur = tunedItems[carbIdx];
      const nextQ = Math.max(0.5, Number((cur.quantity - 0.5).toFixed(2)));
      tunedItems[carbIdx] = buildComboItem(cur.food, nextQ, cur.unit, cur.role, calibration);
      continue;
    }

    // 4. Reduce secondary dal or booster down to 0.5, or remove if still > 800
    const secondaryIdx = tunedItems.findIndex(
      (it) => it.role === 'Dal / Gravy' || it.role === 'Booster'
    );
    if (secondaryIdx !== -1 && tunedItems[secondaryIdx].quantity > 0.5) {
      const cur = tunedItems[secondaryIdx];
      const nextQ = Math.max(0.5, Number((cur.quantity - 0.5).toFixed(2)));
      tunedItems[secondaryIdx] = buildComboItem(cur.food, nextQ, cur.unit, cur.role, calibration);
      continue;
    } else if (secondaryIdx !== -1 && tunedItems.length > 2) {
      tunedItems.splice(secondaryIdx, 1);
      continue;
    }

    // 5. Reduce primary protein anchor
    const anchorIdx = tunedItems.findIndex((it) => it.role === 'Protein Anchor');
    if (anchorIdx !== -1 && tunedItems[anchorIdx].quantity > 0.5) {
      const cur = tunedItems[anchorIdx];
      const step = cur.unit === 'egg_white' ? 1 : 0.25;
      const nextQ = Math.max(0.5, Number((cur.quantity - step).toFixed(2)));
      tunedItems[anchorIdx] = buildComboItem(cur.food, nextQ, cur.unit, cur.role, calibration);
      continue;
    }

    break;
  }

  // Step 2: Maximize Protein within Calorie Headroom (strictly <= 800 kcal)
  for (let iter = 0; iter < 6; iter++) {
    const { calories } = getItemsTotals(tunedItems, calibration);
    if (calories >= MAX_MEAL_CALORIE_BARRIER - 40) break;

    const anchorIdx = tunedItems.findIndex(
      (it) => it.role === 'Protein Anchor' || it.role === 'Booster'
    );
    if (anchorIdx === -1) break;

    const anchor = tunedItems[anchorIdx];
    // Do not arbitrarily multiply single-serving beverages or condiments to consume calories
    if (
      anchor.food.category === 'Beverage' ||
      anchor.unit === 'glass' ||
      anchor.unit === 'cup' ||
      anchor.role === 'Fiber & Side'
    ) {
      break;
    }

    const step =
      anchor.unit === 'egg_white'
        ? 1
        : anchor.unit === 'ladle' || anchor.unit === 'bowl'
        ? 0.5
        : 1;

    const maxQty = anchor.unit === 'egg_white' ? 5 : anchor.unit === 'roti' ? 1 : 2.5;
    if (anchor.quantity + step <= maxQty) {
      const candidateItem = buildComboItem(
        anchor.food,
        anchor.quantity + step,
        anchor.unit,
        anchor.role,
        calibration
      );
      const testList = tunedItems.map((it, idx) => (idx === anchorIdx ? candidateItem : it));
      const testTotals = getItemsTotals(testList, calibration);

      if (testTotals.calories <= MAX_MEAL_CALORIE_BARRIER) {
        tunedItems[anchorIdx] = candidateItem;
      } else {
        break;
      }
    } else {
      break;
    }
  }

  // Runtime verification: ensure every single item belongs to that meal's menu!
  for (const it of tunedItems) {
    if (!menuFoodIds.has(it.food.id)) {
      throw new Error(`CRITICAL: Food item ${it.food.id} (${it.food.name}) is not on ${dayOfWeek} ${mealType} menu!`);
    }
  }

  const finalTotals = getItemsTotals(tunedItems, calibration);
  const mealTitle = mealPlan?.title || `${dayOfWeek} ${mealType}`;
  const proteinDensity = getProteinDensity(finalTotals.protein, finalTotals.calories);

  const mealSpecificRationale = avoidOilyMaidaSweet
    ? mealType === 'BREAKFAST'
      ? `Competitive Zero-Oil Fuel: 100% clean whole foods (boiled egg whites, steamed sprouts, boiled black chana, steamed idli, boiled corn, fresh fruit) with absolute exclusion of oily theplas, puris, parathas, dosas, uttapams, vadas, and fried sev.`
      : mealType === 'LUNCH'
      ? `Competitive Zero-Oil Fuel: Combines protein-dense boiled lentils, kala chana, or chowli with 1 dry whole-wheat atta phulka (0 oil) and raw sliced salad, completely omitting oily bhaji, fried karela/bhindi, bhature, pakodas, and fries.`
      : mealType === 'TIFFIN'
      ? `Clean Fuel Protocol: Hostel 5 PM snacks (Samosa, Pani Puri, White Bread, Maggi, Burger, Chole Kulche) are 100% refined maida or deep-fried and have been purged. Recommended: Hydrate with fresh nimbu pani or tea/coffee, enjoy raw cucumber slices, and observe a clean 5.5-hr digestive rest until dinner (or eat fresh whole fruit / roasted chana from your room).`
      : `Competitive Zero-Oil Fuel: Maximizes lean dinner protein synthesis (defatted soya chunks, chicken curry, egg curry, boiled rajma, boiled akha masoor, dal) with dry atta phulka and raw salad, completely free from heavy cream, malai, butter pats, and sweets.`
    : mealType === 'BREAKFAST'
    ? `Calibrated strictly from ${dayOfWeek} Breakfast. Focuses on scheduled breakfast proteins with controlled breakfast carbs, completely omitting lunch/dinner rotis & rice.`
    : mealType === 'LUNCH'
    ? `Calibrated strictly from ${dayOfWeek} Lunch. Combines scheduled protein-dense sabzi/legumes and dal with exactly 1 plain phulka and fresh salad, keeping boiled eggs strictly excluded.`
    : mealType === 'TIFFIN'
    ? `Calibrated strictly from ${dayOfWeek} Evening Tiffin. Pairs the scheduled snack with bread peanut butter and light refreshments for balanced protein without roti, rice, or excess sugar.`
    : `Calibrated strictly from ${dayOfWeek} Dinner. Maximizes scheduled dinner protein (chicken/paneer/soya/egg curry) paired with dal, fresh salad, and minimal carbs under the 800 kcal barrier.`;

  const tags = avoidOilyMaidaSweet
    ? [
        'Zero Oil',
        'No Thepla / Puri',
        'Zero Maida',
        'Zero Sugar',
        'Max Protein',
        '< 800 kcal',
        'Zero Whey',
      ]
    : ['Hostel Menu', 'Max Protein', 'Low Carb', 'Low Fat', '< 800 kcal', 'Zero Whey'];

  const subtitle = avoidOilyMaidaSweet
    ? `Competitive Zero-Oil Fuel • No Thepla/Puri/Paratha • Strictly < 800 kcal (${finalTotals.calories} kcal • ${finalTotals.protein}g P)`
    : `Max Protein • Min Carbs & Fat • Strictly < 800 kcal (${finalTotals.calories} kcal • ${finalTotals.protein}g P)`;

  const combo: SmartPlateCombo = {
    id: `ultra_opt_${dayOfWeek.toLowerCase()}_${mealType.toLowerCase()}`,
    name: `Optimized ${mealTitle}`,
    subtitle,
    archetype: 'PROTEIN_MAX',
    mealType,
    items: tunedItems,
    totalNutrition: {
      ...finalTotals,
      saturatedFat: 0,
      sugar: 0,
    },
    proteinDensity,
    matchScore: computeMatchScore(finalTotals.calories, finalTotals.protein, targetCalories, targetProtein),
    calorieDelta: Math.round(finalTotals.calories - targetCalories),
    proteinDelta: Number((finalTotals.protein - targetProtein).toFixed(1)),
    tags,
    whyItWorks: mealSpecificRationale,
  };

  return combo;
}

/**
 * Generates the goal-tailored Smart Meal Combo based on the hostel menu of that day & time of meal.
 * Excludes whey, maximizes protein, minimizes carbs/fats/calories, and enforces the fixed 800 kcal barrier.
 */
export function generateSmartPlateCombos(params: PlateSolverParams): SmartPlateCombo[] {
  const {
    allFoods,
    dayOfWeek,
    mealType,
    targetCalories,
    targetProtein,
    dietFilter,
    includeStaples = true,
    calibration,
  } = params;

  // Enforce 800 kcal fixed ceiling on target budget
  const effectiveCalTarget = Math.max(200, Math.min(MAX_MEAL_CALORIE_BARRIER, targetCalories || 650));
  const effectiveProtTarget = Math.max(15, Math.min(90, targetProtein || 40));

  const dayMenu = WEEKLY_HOSTEL_MENU.find((d) => d.day === dayOfWeek) || WEEKLY_HOSTEL_MENU[0];
  const mealPlan =
    dayMenu.meals.find((m) => m.mealType === mealType) ||
    dayMenu.meals[1] ||
    dayMenu.meals[0];

  const allowedFoods = allFoods.filter((f) => isDietAllowed(f, dietFilter));

  const primaryCombo = buildUltraOptimizedMeal({
    mealPlan,
    dayOfWeek,
    mealType,
    allowedFoods,
    dietFilter,
    includeStaples,
    targetCalories: effectiveCalTarget,
    targetProtein: effectiveProtTarget,
    calibration,
    avoidOilyMaidaSweet: params.avoidOilyMaidaSweet ?? true,
  });

  // Return single ultra-optimized meal combo as requested
  return [primaryCombo];
}

/**
 * Converts a SmartPlateCombo into MealTemplateItem[] for saving as a reusable template.
 */
export function comboToTemplateItems(combo: SmartPlateCombo): MealTemplateItem[] {
  return combo.items.map((it) => ({
    foodId: it.food.id,
    foodName: it.food.name,
    dietType: it.food.dietType,
    quantity: it.quantity,
    unit: it.unit,
    grams: it.grams,
    oilLevel: 'Normal',
    nutrition: it.nutrition,
  }));
}
