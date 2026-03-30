import { mealTypeLabels } from "@/lib/constants";
import type {
  DailyNutritionTotals,
  MealDistributionItem,
  MealLogWithFood,
  ProfileFormValues,
  TargetsPreview,
  WeightLog,
  WeightTrendSummary
} from "@/lib/types";
import { roundToInt, roundToSingle, toNumber } from "@/lib/utils";

const activityMultiplierMap = {
  low: 1.375,
  medium: 1.55,
  high: 1.725
} as const;

const gainCaloriesMap = {
  0.25: 275,
  0.5: 550,
  0.75: 825
} as const;

export function calculateTargets(values: ProfileFormValues): TargetsPreview {
  const age = values.age ?? 25;
  const sexAdjustments = {
    male: 5,
    female: -161,
    other: -78,
    prefer_not_to_say: 0
  } as const;

  const sexKey = values.sex ?? "prefer_not_to_say";
  const bmr =
    10 * values.currentWeightKg +
    6.25 * values.heightCm -
    5 * age +
    sexAdjustments[sexKey];
  const maintenanceCalories = bmr * activityMultiplierMap[values.activityLevel];
  const calorieTarget =
    maintenanceCalories + gainCaloriesMap[String(values.gainRateGoal) as keyof typeof gainCaloriesMap];
  const proteinTarget = values.currentWeightKg * 1.8;

  return {
    bmr: roundToInt(bmr),
    maintenanceCalories: roundToInt(maintenanceCalories),
    calorieTarget: roundToInt(calorieTarget),
    proteinTarget: roundToInt(proteinTarget)
  };
}

export function calculateDailyTotals(logs: MealLogWithFood[]): DailyNutritionTotals {
  return logs.reduce<DailyNutritionTotals>(
    (accumulator, log) => {
      const amount = toNumber(log.amount);
      accumulator.calories += toNumber(log.calories_snapshot) * amount;
      accumulator.protein += toNumber(log.protein_snapshot) * amount;
      accumulator.carbs += toNumber(log.carbs_snapshot) * amount;
      accumulator.fat += toNumber(log.fat_snapshot) * amount;
      return accumulator;
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

export function buildMealDistribution(logs: MealLogWithFood[]): MealDistributionItem[] {
  const totals = new Map<MealDistributionItem["mealType"], number>();

  logs.forEach((log) => {
    const calories = toNumber(log.calories_snapshot) * toNumber(log.amount);
    totals.set(log.meal_type, (totals.get(log.meal_type) ?? 0) + calories);
  });

  return (["breakfast", "lunch", "dinner", "snack"] as const).map((mealType) => ({
    mealType,
    label: mealTypeLabels[mealType],
    calories: roundToInt(totals.get(mealType) ?? 0)
  }));
}

function averageWeight(logs: WeightLog[]) {
  if (logs.length === 0) {
    return null;
  }

  const total = logs.reduce((sum, log) => sum + toNumber(log.weight_kg), 0);
  return roundToSingle(total / logs.length);
}

function windowDelta(logs: WeightLog[], length: number) {
  if (logs.length < length) {
    return null;
  }

  const windowLogs = logs.slice(-length);
  const first = toNumber(windowLogs[0].weight_kg);
  const last = toNumber(windowLogs[windowLogs.length - 1].weight_kg);
  return roundToSingle(last - first);
}

export function calculateWeightSummary(
  logs: WeightLog[],
  targetWeightKg: number | null | undefined
): WeightTrendSummary {
  const sortedLogs = [...logs].sort(
    (a, b) => new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime()
  );
  const latest = sortedLogs.at(-1);

  return {
    average7d: averageWeight(sortedLogs.slice(-7)),
    delta7d: windowDelta(sortedLogs, 7),
    delta14d: windowDelta(sortedLogs, 14),
    delta30d: windowDelta(sortedLogs, 30),
    targetGap:
      latest && targetWeightKg != null
        ? roundToSingle(targetWeightKg - toNumber(latest.weight_kg))
        : null
  };
}
