"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

import { calculateTargets } from "@/lib/calculations";
import type { Database, TableInsert } from "@/lib/database.types";
import type {
  FoodCatalogItem,
  FoodFormValues,
  MealLogFormValues,
  MealLogWithFood,
  ProfileFormValues,
  UserProfile,
  WeightFormValues,
  WeightLog
} from "@/lib/types";
import {
  formatShortDate,
  getDayRange,
  getPreviousDate,
  shiftDateKeepingTime,
  toNumber
} from "@/lib/utils";

type TypedClient = SupabaseClient<Database>;

function assertNoError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

export async function fetchUserProfile(supabase: TypedClient, userId: string) {
  const { data, error } = await supabase
    .from("users_profile")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  assertNoError(error);
  return data
    ? ({
        ...data,
        height_cm: toNumber(data.height_cm),
        current_weight_kg: toNumber(data.current_weight_kg),
        target_weight_kg: toNumber(data.target_weight_kg),
        gain_rate_goal: toNumber(data.gain_rate_goal),
        calorie_target: toNumber(data.calorie_target),
        protein_target: toNumber(data.protein_target)
      } as UserProfile)
    : null;
}

export async function upsertUserProfile(
  supabase: TypedClient,
  userId: string,
  values: ProfileFormValues
) {
  const targets = calculateTargets(values);
  const payload: TableInsert<"users_profile"> = {
    user_id: userId,
    height_cm: values.heightCm,
    current_weight_kg: values.currentWeightKg,
    target_weight_kg: values.targetWeightKg,
    age: values.age ?? null,
    sex: values.sex ?? null,
    activity_level: values.activityLevel,
    gain_rate_goal: values.gainRateGoal,
    calorie_target: targets.calorieTarget,
    protein_target: targets.proteinTarget
  };

  const { data, error } = await supabase
    .from("users_profile")
    .upsert(payload, { onConflict: "user_id" })
    .select("*")
    .single();

  assertNoError(error);

  await saveWeightLog(supabase, userId, {
    weightKg: values.currentWeightKg,
    loggedAt: new Date().toISOString()
  });

  return data as UserProfile;
}

export async function fetchFoodCatalog(supabase: TypedClient, userId: string) {
  const [{ data: foods, error: foodsError }, { data: favorites, error: favoritesError }] =
    await Promise.all([
      supabase
        .from("food_items")
        .select("*")
        .or(`user_id.is.null,user_id.eq.${userId}`)
        .order("name", { ascending: true }),
      supabase
        .from("favorite_foods")
        .select("food_item_id")
        .eq("user_id", userId)
    ]);

  assertNoError(foodsError);
  assertNoError(favoritesError);

  const favoriteSet = new Set((favorites ?? []).map((item) => item.food_item_id));

  return (foods ?? []).map((item) => ({
    ...item,
    calories: toNumber(item.calories),
    protein: toNumber(item.protein),
    carbs: toNumber(item.carbs),
    fat: toNumber(item.fat),
    resolvedFavorite: item.user_id === userId ? item.is_favorite : favoriteSet.has(item.id),
    source: item.user_id ? "custom" : "builtin"
  })) as FoodCatalogItem[];
}

export async function createFoodItem(
  supabase: TypedClient,
  userId: string,
  values: FoodFormValues
) {
  const { data, error } = await supabase
    .from("food_items")
    .insert({
      user_id: userId,
      name: values.name,
      unit: values.unit,
      calories: values.calories,
      protein: values.protein,
      carbs: values.carbs,
      fat: values.fat
    })
    .select("*")
    .single();

  assertNoError(error);
  return data;
}

export async function deleteFoodItem(
  supabase: TypedClient,
  userId: string,
  foodItemId: string
) {
  const { error } = await supabase
    .from("food_items")
    .delete()
    .eq("id", foodItemId)
    .eq("user_id", userId);

  assertNoError(error);
}

export async function toggleFoodFavorite(
  supabase: TypedClient,
  userId: string,
  food: FoodCatalogItem
) {
  if (food.source === "custom") {
    const { error } = await supabase
      .from("food_items")
      .update({ is_favorite: !food.resolvedFavorite })
      .eq("id", food.id)
      .eq("user_id", userId);

    assertNoError(error);
    return;
  }

  if (food.resolvedFavorite) {
    const { error } = await supabase
      .from("favorite_foods")
      .delete()
      .eq("user_id", userId)
      .eq("food_item_id", food.id);

    assertNoError(error);
    return;
  }

  const { error } = await supabase.from("favorite_foods").insert({
    user_id: userId,
    food_item_id: food.id
  });

  assertNoError(error);
}

export async function fetchMealLogsByDate(
  supabase: TypedClient,
  userId: string,
  dateInput: string
) {
  const { startIso, endIso } = getDayRange(dateInput);
  const { data, error } = await supabase
    .from("meal_logs")
    .select(
      "*, food_item:food_items(id, name, unit)"
    )
    .eq("user_id", userId)
    .gte("logged_at", startIso)
    .lt("logged_at", endIso)
    .order("logged_at", { ascending: true });

  assertNoError(error);

  return ((data ?? []) as Array<
    Database["public"]["Tables"]["meal_logs"]["Row"] & {
      food_item: { id: string; name: string; unit: string } | null;
    }
  >).map((item) => ({
    ...item,
    calories_snapshot: toNumber(item.calories_snapshot),
    protein_snapshot: toNumber(item.protein_snapshot),
    carbs_snapshot: toNumber(item.carbs_snapshot),
    fat_snapshot: toNumber(item.fat_snapshot),
    amount: toNumber(item.amount),
    displayName:
      item.custom_food_name ?? item.food_item?.name ?? "已删除食物",
    unitLabel: item.unit_snapshot ?? item.food_item?.unit ?? "份"
  })) as MealLogWithFood[];
}

export async function saveMealLog(
  supabase: TypedClient,
  userId: string,
  values: MealLogFormValues
) {
  const { data: foodItem, error: foodError } = await supabase
    .from("food_items")
    .select("*")
    .eq("id", values.foodItemId)
    .or(`user_id.is.null,user_id.eq.${userId}`)
    .single();

  assertNoError(foodError);

  const payload: TableInsert<"meal_logs"> = {
    user_id: userId,
    food_item_id: foodItem.id,
    custom_food_name: foodItem.name,
    amount: values.amount,
    meal_type: values.mealType,
    logged_at: values.loggedAt,
    note: values.note?.trim() || null,
    unit_snapshot: foodItem.unit,
    calories_snapshot: toNumber(foodItem.calories),
    protein_snapshot: toNumber(foodItem.protein),
    carbs_snapshot: toNumber(foodItem.carbs),
    fat_snapshot: toNumber(foodItem.fat)
  };

  if (values.logId) {
    const { error } = await supabase
      .from("meal_logs")
      .update(payload)
      .eq("id", values.logId)
      .eq("user_id", userId);

    assertNoError(error);
    return;
  }

  const { error } = await supabase.from("meal_logs").insert(payload);
  assertNoError(error);
}

export async function deleteMealLog(
  supabase: TypedClient,
  userId: string,
  logId: string
) {
  const { error } = await supabase
    .from("meal_logs")
    .delete()
    .eq("id", logId)
    .eq("user_id", userId);

  assertNoError(error);
}

export async function copyPreviousDayLogs(
  supabase: TypedClient,
  userId: string,
  targetDateInput: string
) {
  const previousDate = getPreviousDate(targetDateInput);
  const previousLogs = await fetchMealLogsByDate(supabase, userId, previousDate);

  if (previousLogs.length === 0) {
    return 0;
  }

  const payload = previousLogs.map<TableInsert<"meal_logs">>((log) => ({
    user_id: userId,
    food_item_id: log.food_item_id,
    custom_food_name: log.custom_food_name,
    amount: log.amount,
    meal_type: log.meal_type,
    logged_at: shiftDateKeepingTime(log.logged_at, targetDateInput),
    note: log.note,
    unit_snapshot: log.unit_snapshot,
    calories_snapshot: toNumber(log.calories_snapshot),
    protein_snapshot: toNumber(log.protein_snapshot),
    carbs_snapshot: toNumber(log.carbs_snapshot),
    fat_snapshot: toNumber(log.fat_snapshot)
  }));

  const { error } = await supabase.from("meal_logs").insert(payload);
  assertNoError(error);

  return payload.length;
}

export async function fetchWeightLogs(
  supabase: TypedClient,
  userId: string,
  days = 30
) {
  const start = new Date();
  start.setDate(start.getDate() - days);

  const { data, error } = await supabase
    .from("weight_logs")
    .select("*")
    .eq("user_id", userId)
    .gte("logged_at", start.toISOString())
    .order("logged_at", { ascending: true });

  assertNoError(error);
  return (data ?? []).map((item) => ({
    ...item,
    weight_kg: toNumber(item.weight_kg)
  })) as WeightLog[];
}

export async function fetchWeightForDate(
  supabase: TypedClient,
  userId: string,
  dateInput: string
) {
  const { startIso, endIso } = getDayRange(dateInput);
  const { data, error } = await supabase
    .from("weight_logs")
    .select("*")
    .eq("user_id", userId)
    .gte("logged_at", startIso)
    .lt("logged_at", endIso)
    .order("logged_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  assertNoError(error);
  return data
    ? ({
        ...data,
        weight_kg: toNumber(data.weight_kg)
      } as WeightLog)
    : null;
}

export async function saveWeightLog(
  supabase: TypedClient,
  userId: string,
  values: WeightFormValues
) {
  const dateInput = formatShortDate(values.loggedAt);
  const existing = await fetchWeightForDate(supabase, userId, dateInput);

  if (existing) {
    const { error } = await supabase
      .from("weight_logs")
      .update({
        weight_kg: values.weightKg,
        logged_at: values.loggedAt
      })
      .eq("id", existing.id)
      .eq("user_id", userId);

    assertNoError(error);
  } else {
    const { error } = await supabase.from("weight_logs").insert({
      user_id: userId,
      weight_kg: values.weightKg,
      logged_at: values.loggedAt
    });

    assertNoError(error);
  }

  const { error: profileError } = await supabase
    .from("users_profile")
    .update({ current_weight_kg: values.weightKg })
    .eq("user_id", userId);

  assertNoError(profileError);
}

export async function deleteWeightLog(
  supabase: TypedClient,
  userId: string,
  logId: string
) {
  const { error } = await supabase
    .from("weight_logs")
    .delete()
    .eq("id", logId)
    .eq("user_id", userId);

  assertNoError(error);

  const { data: latest, error: latestError } = await supabase
    .from("weight_logs")
    .select("weight_kg")
    .eq("user_id", userId)
    .order("logged_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  assertNoError(latestError);

  if (latest) {
    const { error: profileError } = await supabase
      .from("users_profile")
      .update({ current_weight_kg: toNumber(latest.weight_kg) })
      .eq("user_id", userId);

    assertNoError(profileError);
  }
}
