export interface HostelMealPlan {
  mealType: 'BREAKFAST' | 'LUNCH' | 'TIFFIN' | 'DINNER';
  title: string;
  timeRange: string;
  foodIds: string[];
  sidesFoodIds?: string[];
  notes?: string;
}

export interface HostelDayMenu {
  day: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
  dayIndex: number; // 1 for Mon, ..., 6 for Sat, 0 for Sun (matching Date.getDay())
  meals: HostelMealPlan[];
}

export const LUNCH_SIDES_FOOD_IDS = [
  'side_onion_salad',
  'side_carrot_salad',
  'side_cucumber_salad',
  'side_tomato_salad',
  'side_green_chilli',
  'side_lemon_wedge',
  'side_pickle_achar',
  'staple_roti_plain',
  'staple_roti_butter',
  'side_butter_pat',
];

export const DINNER_SIDES_FOOD_IDS = [
  'side_onion_salad',
  'side_cucumber_salad',
  'side_beetroot_salad',
  'side_tomato_salad',
  'side_green_chilli',
  'side_lemon_wedge',
  'side_pickle_achar',
  'staple_roti_plain',
  'staple_roti_butter',
  'side_butter_pat',
];

export const BREAKFAST_BEVERAGES_FOOD_IDS = [
  'staple_bread_butter',
  'staple_bread_jam',
  'staple_bread_nutella',
  'staple_bread_peanut_butter',
  'bev_tea_chai',
  'bev_coffee',
  'staple_milk',
  'staple_milk_untoned',
  'bev_bournvita_milk',
  'staple_banana',
];

export const TIFFIN_BEVERAGES_FOOD_IDS = [
  'staple_bread_butter',
  'staple_bread_jam',
  'staple_bread_nutella',
  'staple_bread_peanut_butter',
  'bev_tea_chai',
  'bev_coffee',
];

export const HOSTEL_MENU_DISCLAIMER =
  'Slight change may occur as per the non-availability of raw items in market';

export const WEEKLY_HOSTEL_MENU: HostelDayMenu[] = [
  {
    day: 'MONDAY',
    dayIndex: 1,
    meals: [
      {
        mealType: 'BREAKFAST',
        title: 'Monday Breakfast',
        timeRange: '07:30 - 09:30',
        foodIds: [
          'mon_poha_sev',
          'mon_chana_curry',
          'mon_boiled_chana',
          'staple_omelette',
          'staple_omelette_single',
          'staple_chocos',
          ...BREAKFAST_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'LUNCH',
        title: 'Monday Lunch',
        timeRange: '12:30 - 14:30',
        foodIds: [
          'mon_paneer_matar',
          'mon_french_fry',
          'mon_dal_tadka',
          'mon_jeera_rice',
          'mon_buttermilk',
        ],
        sidesFoodIds: LUNCH_SIDES_FOOD_IDS,
      },
      {
        mealType: 'TIFFIN',
        title: 'Monday Tiffin',
        timeRange: '17:00 - 18:30',
        foodIds: [
          'mon_bread_pakoda',
          'side_green_chutney',
          'staple_lemon_juice',
          'side_lemon_wedge',
          ...TIFFIN_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'DINNER',
        title: 'Monday Dinner',
        timeRange: '19:30 - 21:30',
        foodIds: [
          'mon_kaju_curry',
          'mon_methi_aloo',
          'mon_jeera_rice',
          'mon_dal_lasooni',
          'wed_rasgulla',
        ],
        sidesFoodIds: DINNER_SIDES_FOOD_IDS,
      },
    ],
  },
  {
    day: 'TUESDAY',
    dayIndex: 2,
    meals: [
      {
        mealType: 'BREAKFAST',
        title: 'Tuesday Breakfast',
        timeRange: '07:30 - 09:30',
        foodIds: [
          'wed_idli',
          'wed_vada',
          'staple_sambar',
          'staple_coconut_chutney',
          'staple_boiled_egg_whole',
          'staple_egg_white',
          'wed_muesli',
          'staple_sweet_corn',
          ...BREAKFAST_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'LUNCH',
        title: 'Tuesday Lunch',
        timeRange: '12:30 - 14:30',
        foodIds: [
          'wed_karela_fry',
          'sun_kala_chana',
          'sat_dal_fry',
          'sat_veg_biryani',
          'staple_curd',
        ],
        sidesFoodIds: LUNCH_SIDES_FOOD_IDS,
      },
      {
        mealType: 'TIFFIN',
        title: 'Tuesday Tiffin',
        timeRange: '17:00 - 18:30',
        foodIds: [
          'tue_samosa',
          'side_green_chutney',
          'side_tomato_ketchup',
          'staple_rasana',
          ...TIFFIN_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'DINNER',
        title: 'Tuesday Dinner',
        timeRange: '19:30 - 21:30',
        foodIds: [
          'tue_rajma',
          'sat_cabbage_dry',
          'staple_mix_dal',
          'staple_rice_plain',
          'thu_kalakand',
        ],
        sidesFoodIds: DINNER_SIDES_FOOD_IDS,
      },
    ],
  },
  {
    day: 'WEDNESDAY',
    dayIndex: 3,
    meals: [
      {
        mealType: 'BREAKFAST',
        title: 'Wednesday Breakfast',
        timeRange: '07:30 - 09:30',
        foodIds: [
          'wed_methi_thepla',
          'wed_tomato_chutney',
          'tue_matki_sprouts',
          'staple_cornflakes',
          'sun_egg_bhurji',
          ...BREAKFAST_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'LUNCH',
        title: 'Wednesday Lunch',
        timeRange: '12:30 - 14:30',
        foodIds: [
          'fri_chole_bhature',
          'fri_chana_dal',
          'staple_rice_plain',
          'fri_lassi',
          'staple_udad_papad',
        ],
        sidesFoodIds: LUNCH_SIDES_FOOD_IDS,
      },
      {
        mealType: 'TIFFIN',
        title: 'Wednesday Tiffin',
        timeRange: '17:00 - 18:30',
        foodIds: [
          'fri_pani_puri',
          'side_green_chutney',
          'side_imli_chutney',
          'staple_peanut_butter',
          'thu_chocolate_milkshake',
          ...TIFFIN_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'DINNER',
        title: 'Wednesday Dinner',
        timeRange: '19:30 - 21:30',
        foodIds: [
          'staple_rice_plain',
          'fri_palak_paneer',
          'wed_chicken_biryani',
          'staple_veg_raita',
          'fri_fruit_custard',
        ],
        sidesFoodIds: DINNER_SIDES_FOOD_IDS,
        notes: 'Chicken Biryani is NON-VEG option. Palak Paneer & Rice is VEG option.',
      },
    ],
  },
  {
    day: 'THURSDAY',
    dayIndex: 4,
    meals: [
      {
        mealType: 'BREAKFAST',
        title: 'Thursday Breakfast',
        timeRange: '07:30 - 09:30',
        foodIds: [
          'thu_rava_upma',
          'fri_sheera',
          'staple_coconut_chutney',
          'staple_moong_sprouts',
          'staple_chocos',
          'staple_boiled_egg_whole',
          'staple_egg_white',
          ...BREAKFAST_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'LUNCH',
        title: 'Thursday Lunch',
        timeRange: '12:30 - 14:30',
        foodIds: [
          'thu_kadhi_pakoda',
          'thu_chowli',
          'thu_dal_makhani',
          'staple_rice_plain',
          'staple_fryums',
          'staple_lemon_juice',
        ],
        sidesFoodIds: LUNCH_SIDES_FOOD_IDS,
      },
      {
        mealType: 'TIFFIN',
        title: 'Thursday Tiffin',
        timeRange: '17:00 - 18:30',
        foodIds: [
          'thu_veg_maggi',
          'side_tomato_ketchup',
          'staple_lemon_juice',
          ...TIFFIN_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'DINNER',
        title: 'Thursday Dinner',
        timeRange: '19:30 - 21:30',
        foodIds: [
          'thu_mushroom_babycorn',
          'tue_jeera_aloo',
          'thu_akha_masoor',
          'staple_rice_plain',
          'thu_jalebi',
        ],
        sidesFoodIds: DINNER_SIDES_FOOD_IDS,
      },
    ],
  },
  {
    day: 'FRIDAY',
    dayIndex: 5,
    meals: [
      {
        mealType: 'BREAKFAST',
        title: 'Friday Breakfast',
        timeRange: '07:30 - 09:30',
        foodIds: [
          'sun_aalu_paratha',
          'tue_matki_sprouts',
          'tue_paneer_bhurji',
          'staple_boiled_egg_whole',
          'staple_egg_white',
          'wed_muesli',
          ...BREAKFAST_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'LUNCH',
        title: 'Friday Lunch',
        timeRange: '12:30 - 14:30',
        foodIds: [
          'mon_bhindi_fry',
          'fri_sev_bhaji',
          'fri_masala_rice',
          'sat_dal_fry',
          'fri_rose_milkshake',
        ],
        sidesFoodIds: LUNCH_SIDES_FOOD_IDS,
      },
      {
        mealType: 'TIFFIN',
        title: 'Friday Tiffin',
        timeRange: '17:00 - 18:30',
        foodIds: [
          'wed_chole_kulche',
          'wed_cold_coffee',
          ...TIFFIN_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'DINNER',
        title: 'Friday Dinner',
        timeRange: '19:30 - 21:30',
        foodIds: [
          'wed_shahi_paneer_red',
          'fri_chicken_curry',
          'tue_dal_kolhapuri',
          'staple_rice_plain',
          'fri_rice_kheer',
        ],
        sidesFoodIds: DINNER_SIDES_FOOD_IDS,
        notes: 'Chicken Curry is NON-VEG option. Shahi Paneer (Red) is VEG option.',
      },
    ],
  },
  {
    day: 'SATURDAY',
    dayIndex: 6,
    meals: [
      {
        mealType: 'BREAKFAST',
        title: 'Saturday Breakfast',
        timeRange: '07:30 - 09:30',
        foodIds: [
          'sat_puri_bhaji',
          'sun_egg_bhurji',
          'staple_chocos',
          'mon_boiled_chana',
          ...BREAKFAST_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'LUNCH',
        title: 'Saturday Lunch',
        timeRange: '12:30 - 14:30',
        foodIds: [
          'sat_aloo_gobi',
          'sat_stuffed_tomato_curry',
          'wed_curd_rice',
          'staple_fryums',
          'sun_boondi_raita',
        ],
        sidesFoodIds: LUNCH_SIDES_FOOD_IDS,
      },
      {
        mealType: 'TIFFIN',
        title: 'Saturday Tiffin',
        timeRange: '17:00 - 18:30',
        foodIds: [
          'sat_veg_burger',
          'side_green_chutney',
          'side_cucumber_salad',
          'side_tomato_ketchup',
          'staple_peanut_butter',
          ...TIFFIN_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'DINNER',
        title: 'Saturday Dinner',
        timeRange: '19:30 - 21:30',
        foodIds: [
          'sat_methi_malai_matar',
          'thu_soya_chilly',
          'staple_rice_plain',
          'mon_dal_tadka',
          'mon_gulab_jamun',
        ],
        sidesFoodIds: DINNER_SIDES_FOOD_IDS,
      },
    ],
  },
  {
    day: 'SUNDAY',
    dayIndex: 0, // In JS getDay(), 0 is Sunday
    meals: [
      {
        mealType: 'BREAKFAST',
        title: 'Sunday Breakfast',
        timeRange: '08:00 - 10:00',
        foodIds: [
          'thu_masala_dosa',
          'thu_uttapam',
          'staple_coconut_chutney',
          'thu_red_chutney',
          'staple_sambar',
          'staple_sweet_corn',
          'staple_boiled_egg_whole',
          'staple_egg_white',
          'staple_cornflakes',
          ...BREAKFAST_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'LUNCH',
        title: 'Sunday Lunch',
        timeRange: '12:30 - 14:30',
        foodIds: [
          'sun_aloo_bhandara',
          'sun_baigan_bharta',
          'tue_methi_puri',
          'tue_dal_kolhapuri',
          'staple_rice_plain',
          'staple_udad_papad',
          'staple_curd',
        ],
        sidesFoodIds: LUNCH_SIDES_FOOD_IDS,
      },
      {
        mealType: 'TIFFIN',
        title: 'Sunday Tiffin',
        timeRange: '17:00 - 18:30',
        foodIds: [
          'sun_dahi_papadi_chaat',
          'side_green_chutney',
          'side_imli_chutney',
          'tue_kokam_sharbat',
          ...TIFFIN_BEVERAGES_FOOD_IDS,
        ],
      },
      {
        mealType: 'DINNER',
        title: 'Sunday Dinner',
        timeRange: '19:30 - 21:30',
        foodIds: [
          'mon_chole_amritsari',
          'sun_egg_curry',
          'mon_jeera_rice',
          'mon_dal_tadka',
          'sun_ice_cream',
          'sun_chocobar',
        ],
        sidesFoodIds: DINNER_SIDES_FOOD_IDS,
        notes: 'Egg Curry contains eggs. Chole Amritsari is pure veg.',
      },
    ],
  },
];
