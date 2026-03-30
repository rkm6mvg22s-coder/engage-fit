"use client";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip
} from "recharts";

import { EmptyState } from "@/components/ui/empty-state";
import { chartPalette } from "@/lib/constants";
import type { MealDistributionItem } from "@/lib/types";

export function MealDistributionChart({
  data
}: {
  data: MealDistributionItem[];
}) {
  const hasData = data.some((item) => item.calories > 0);

  if (!hasData) {
    return (
      <EmptyState
        title="今天还没有餐次热量分布"
        description="添加一条饮食记录后，这里会自动显示早餐、午餐、晚餐和加餐的热量分布。"
      />
    );
  }

  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="calories"
            nameKey="label"
            innerRadius={58}
            outerRadius={92}
            paddingAngle={3}
          >
            {data.map((entry, index) => (
              <Cell
                key={entry.mealType}
                fill={chartPalette[index % chartPalette.length]}
              />
            ))}
          </Pie>
          <Tooltip formatter={(value: number) => [`${value} kcal`, "热量"]} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
