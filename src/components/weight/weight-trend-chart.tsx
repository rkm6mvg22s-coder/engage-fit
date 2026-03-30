"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

import { EmptyState } from "@/components/ui/empty-state";

export function WeightTrendChart({
  data
}: {
  data: Array<{ date: string; weight: number }>;
}) {
  if (data.length === 0) {
    return (
      <EmptyState
        title="还没有体重趋势数据"
        description="记录第一条晨起体重后，这里会显示折线图和变化趋势。"
      />
    );
  }

  return (
    <div className="h-80">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="date" stroke="#64748b" />
          <YAxis stroke="#64748b" domain={["dataMin - 1", "dataMax + 1"]} />
          <Tooltip formatter={(value: number) => [`${value} kg`, "体重"]} />
          <Line
            type="monotone"
            dataKey="weight"
            stroke="#16a34a"
            strokeWidth={3}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
