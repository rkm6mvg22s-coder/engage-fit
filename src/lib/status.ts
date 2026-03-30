import type { GainStatusSummary, WeightLog } from "@/lib/types";
import { toNumber } from "@/lib/utils";

export function isWeightTrendStalled(weightLogs: WeightLog[]) {
  if (weightLogs.length < 7) {
    return false;
  }

  const recent = [...weightLogs]
    .sort((a, b) => new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime())
    .slice(-7);

  const first = toNumber(recent[0].weight_kg);
  const last = toNumber(recent[recent.length - 1].weight_kg);

  // 7 天内净增长低于 0.2kg，视为增长停滞，便于给出更积极的增重提示。
  return last - first < 0.2;
}

export function buildGainStatus(params: {
  calorieTarget: number;
  caloriesConsumed: number;
  proteinTarget: number;
  proteinConsumed: number;
  hasBreakfast: boolean;
  weightLogs: WeightLog[];
  now?: Date;
}): GainStatusSummary {
  const now = params.now ?? new Date();
  const calorieRate =
    params.calorieTarget > 0 ? params.caloriesConsumed / params.calorieTarget : 0;
  const proteinRate =
    params.proteinTarget > 0 ? params.proteinConsumed / params.proteinTarget : 0;
  const weightTrendStalled = isWeightTrendStalled(params.weightLogs);
  const tips: string[] = [];

  if (!params.hasBreakfast) {
    tips.push("今天还没有记录早餐");
  }

  if (now.getHours() >= 16 && calorieRate < 0.5) {
    tips.push("今天摄入偏低，建议加餐");
  }

  if (weightTrendStalled) {
    tips.push("可以考虑上调每日目标热量");
  }

  const calorieMessage =
    calorieRate >= 1
      ? "今天热量摄入良好"
      : calorieRate >= 0.8
        ? "今天热量已经接近目标"
        : "今天热量仍需补足";

  const proteinMessage =
    proteinRate >= 1
      ? "蛋白质摄入已经达标"
      : proteinRate >= 0.75
        ? "蛋白质接近目标"
        : "蛋白质仍不足";

  const weightMessage = weightTrendStalled
    ? "最近体重增长偏慢"
    : "最近体重趋势基本正常";

  return {
    calorieRate,
    proteinRate,
    weightTrendStalled,
    calorieMessage,
    proteinMessage,
    weightMessage,
    tips
  };
}
