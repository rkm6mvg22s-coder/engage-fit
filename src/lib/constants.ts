import type { ActivityLevel, MealType, Sex } from "@/lib/types";

export const appName = "GainLog";

export const navItems = [
  { href: "/", label: "首页" },
  { href: "/log", label: "记录" },
  { href: "/foods", label: "食物" },
  { href: "/weight", label: "体重" },
  { href: "/history", label: "历史" },
  { href: "/settings", label: "设置" }
] as const;

export const mealTypeLabels: Record<MealType, string> = {
  breakfast: "早餐",
  lunch: "午餐",
  dinner: "晚餐",
  snack: "加餐"
};

export const mealTypeOptions: Array<{ value: MealType; label: string }> = [
  { value: "breakfast", label: "早餐" },
  { value: "lunch", label: "午餐" },
  { value: "dinner", label: "晚餐" },
  { value: "snack", label: "加餐" }
];

export const activityLevelOptions: Array<{
  value: ActivityLevel;
  label: string;
  description: string;
}> = [
  { value: "low", label: "低", description: "久坐、轻度活动" },
  { value: "medium", label: "中", description: "每周有规律训练" },
  { value: "high", label: "高", description: "高频训练或体力活动较多" }
];

export const gainRateOptions = [
  { value: 0.25, label: "每周 0.25kg" },
  { value: 0.5, label: "每周 0.5kg" },
  { value: 0.75, label: "每周 0.75kg" }
] as const;

export const sexOptions: Array<{ value: Sex | "unspecified"; label: string }> = [
  { value: "unspecified", label: "不填写" },
  { value: "male", label: "男" },
  { value: "female", label: "女" },
  { value: "other", label: "其他" },
  { value: "prefer_not_to_say", label: "不便透露" }
];

export const chartPalette = ["#16a34a", "#f59e0b", "#0ea5e9", "#94a3b8"];
