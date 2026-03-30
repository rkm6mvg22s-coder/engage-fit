import type { TableRow } from "@/lib/database.types";

export type MealType = TableRow<"meal_logs">["meal_type"];
export type ActivityLevel = TableRow<"users_profile">["activity_level"];
export type Sex = NonNullable<TableRow<"users_profile">["sex"]>;

export type UserProfile = TableRow<"users_profile">;
export type FoodItem = TableRow<"food_items">;
export type FavoriteFood = TableRow<"favorite_foods">;
export type MealLog = TableRow<"meal_logs">;
export type WeightLog = TableRow<"weight_logs">;

export interface TargetsPreview {
  bmr: number;
  maintenanceCalories: number;
  calorieTarget: number;
  proteinTarget: number;
}

export interface FoodCatalogItem extends FoodItem {
  resolvedFavorite: boolean;
  source: "builtin" | "custom";
}

export interface MealLogWithFood extends MealLog {
  displayName: string;
  unitLabel: string;
}

export interface DailyNutritionTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealDistributionItem {
  mealType: MealType;
  label: string;
  calories: number;
}

export interface WeightTrendSummary {
  average7d: number | null;
  delta7d: number | null;
  delta14d: number | null;
  delta30d: number | null;
  targetGap: number | null;
}

export interface GainStatusSummary {
  calorieRate: number;
  proteinRate: number;
  weightTrendStalled: boolean;
  calorieMessage: string;
  proteinMessage: string;
  weightMessage: string;
  tips: string[];
}

export interface ProfileFormValues {
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  age?: number | null;
  sex?: Sex | null;
  activityLevel: ActivityLevel;
  gainRateGoal: 0.25 | 0.5 | 0.75;
}

export interface FoodFormValues {
  name: string;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealLogFormValues {
  logId?: string;
  foodItemId: string;
  amount: number;
  mealType: MealType;
  loggedAt: string;
  note?: string;
}

export interface WeightFormValues {
  weightKg: number;
  loggedAt: string;
}
