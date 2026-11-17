export type DietType = 'VEG' | 'EGG' | 'NON-VEG';

export type MealType = 'BREAKFAST' | 'LUNCH' | 'TIFFIN' | 'DINNER' | 'SNACK';

export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export type ServingUnit =
  | 'g'
  | 'kg'
  | 'ml'
  | 'l'
  | 'piece'
  | 'serving'
  | 'cup'
  | 'bowl'
  | 'ladle'
  | 'spoon'
  | 'tsp'
  | 'tbsp'
  | 'roti'
  | 'paratha'
  | 'egg'
  | 'egg_white'
  | 'scoop'
  | 'glass'
  | 'pav'
  | 'idli'
  | 'vada'
  | 'dosa'
  | 'puri'
  | 'plate';

export interface ServingOption {
  unit: ServingUnit;
  label: string;
  grams: number; // Conversion to grams/ml
}

export interface RecipeIngredient {
  name: string;
  amount: string;
  estimatedCalories: number;
  estimatedProtein: number;
}

export interface MacroNutrients {
  calories: number; // kcal
  protein: number;  // g
  carbs: number;    // g
  fat: number;      // g
  fiber: number;    // g
  sugar?: number;   // g
  saturatedFat?: number; // g
}

export interface MicroNutrients {
  // Minerals (mg unless noted)
  calcium?: number;    // mg
  iron?: number;       // mg
  magnesium?: number;  // mg
  phosphorus?: number; // mg
  potassium?: number;  // mg
  sodium?: number;     // mg
  zinc?: number;       // mg
  copper?: number;     // mg
  manganese?: number;  // mg
  selenium?: number;   // µg
  // Vitamins
  vitaminA?: number;   // µg RAE
  vitaminC?: number;   // mg
  vitaminD?: number;   // IU / µg
  vitaminE?: number;   // mg
  vitaminK?: number;   // µg
  vitaminB1?: number;  // mg (Thiamin)
  vitaminB2?: number;  // mg (Riboflavin)
  vitaminB3?: number;  // mg (Niacin)
  vitaminB5?: number;  // mg (Pantothenic Acid)
  vitaminB6?: number;  // mg
  folate?: number;     // µg (B9)
  vitaminB12?: number; // µg
  // Other
  cholesterol?: number;// mg
}

export interface FoodItem {
  id: string;
  name: string;
  hindiName?: string;
  aliases?: string[];
  category: 'Dal' | 'Sabzi' | 'Paneer' | 'Egg' | 'Chicken' | 'Rice' | 'Bread/Roti' | 'Breakfast' | 'Snack/Tiffin' | 'Dessert' | 'Beverage' | 'Dairy' | 'Fruit' | 'Salad/Side' | 'Condiment' | 'Supplement' | 'Custom';
  dietType: DietType;
  mealTypes: MealType[];
  isHostelMenu: boolean;
  dayOfWeek?: ('MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY')[];
  defaultServing: {
    amount: number;
    unit: ServingUnit;
    grams: number;
  };
  servingOptions: ServingOption[];
  // Nutritional values per 100g
  per100g: MacroNutrients & MicroNutrients;
  // Oil adjustment support for fried/gravy foods
  supportsOilAdjustment?: boolean;
  baseOilGramsPerServing?: number;
  // Recipe transparency
  recipeExplanation?: string;
  recipeIngredients?: RecipeIngredient[];
  confidence: ConfidenceLevel;
  foodQualityCategory?: 'Protein' | 'Vegetable' | 'Fruit' | 'Legume' | 'Dairy' | 'Whole Grain' | 'Processed/Sweet/Fried';
  notes?: string;
  isCustom?: boolean;
  customizedPer100g?: Partial<MacroNutrients>;
}

export interface LoggedFoodItem {
  id: string;
  foodId: string;
  foodName: string;
  dietType: DietType;
  mealType: MealType;
  quantity: number;
  unit: ServingUnit;
  grams: number;
  oilLevel?: 'Low' | 'Normal' | 'High';
  oilOffsetGrams?: number;
  // Computed nutrition for this log
  nutrition: MacroNutrients & MicroNutrients;
  loggedAt: string; // ISO or HH:mm
  notes?: string;
}

export interface DayLog {
  date: string; // YYYY-MM-DD
  meals: LoggedFoodItem[];
  waterMl: number;
  waterTargetMl: number;
  weightKg?: number;
  waistInches?: number;
  steps?: number;
  notes?: string;
}

export interface MealTemplateItem {
  foodId: string;
  foodName: string;
  dietType: DietType;
  quantity: number;
  unit: ServingUnit;
  grams: number;
  oilLevel?: 'Low' | 'Normal' | 'High';
  nutrition: MacroNutrients & MicroNutrients;
}

export interface MealTemplate {
  id: string;
  name: string;
  description?: string;
  defaultMealType: MealType;
  userId?: 'vaibhav' | 'manav' | 'shared';
  items: MealTemplateItem[];
  totalNutrition: MacroNutrients & MicroNutrients;
  tags?: string[];
  isDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}
