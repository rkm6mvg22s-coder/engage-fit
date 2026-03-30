"use client";

import { useEffect, useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { LoadingBlock } from "@/components/ui/loading-block";
import { StatCard } from "@/components/ui/stat-card";
import { mealTypeOptions } from "@/lib/constants";
import { calculateDailyTotals } from "@/lib/calculations";
import { fetchMealLogsByDate, fetchWeightForDate } from "@/lib/data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { MealLogWithFood } from "@/lib/types";
import {
  formatCalories,
  formatDateLabel,
  formatTime,
  roundToInt,
  todayInputValue
} from "@/lib/utils";
import { usePageGuard } from "@/hooks/use-page-guard";

export function HistoryView() {
  const { user, profile, loading, configError } = usePageGuard({
    requireProfile: true
  });
  const [selectedDate, setSelectedDate] = useState(todayInputValue());
  const [logs, setLogs] = useState<MealLogWithFood[]>([]);
  const [weight, setWeight] = useState<number | null>(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      if (!user) {
        return;
      }

      setPageLoading(true);
      setMessage("");

      try {
        const supabase = getSupabaseBrowserClient();
        const [dailyLogs, dailyWeight] = await Promise.all([
          fetchMealLogsByDate(supabase, user.id, selectedDate),
          fetchWeightForDate(supabase, user.id, selectedDate)
        ]);

        setLogs(dailyLogs);
        setWeight(dailyWeight?.weight_kg ?? null);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "读取历史记录失败。");
      } finally {
        setPageLoading(false);
      }
    }

    if (!loading && user && profile) {
      void load();
    }
  }, [loading, profile, selectedDate, user]);

  if (loading || pageLoading) {
    return <LoadingBlock label="正在加载历史记录..." />;
  }

  if (configError) {
    return <Card>{configError}</Card>;
  }

  const totals = calculateDailyTotals(logs);

  return (
    <div className="space-y-6">
      <PageHeader
        title="历史记录"
        description="按日期回看那天吃了多少、蛋白够不够、以及当天有没有记录体重。"
      />

      {message ? (
        <div className="rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <Card className="space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm text-muted">选择日期</p>
            <p className="mt-2 text-lg font-semibold text-foreground">
              {formatDateLabel(selectedDate, "yyyy年M月d日")}
            </p>
          </div>
          <Input
            className="md:max-w-xs"
            type="date"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
          />
        </div>
      </Card>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="总热量" value={formatCalories(totals.calories)} />
        <StatCard title="总蛋白" value={`${roundToInt(totals.protein)} g`} />
        <StatCard title="总碳水" value={`${roundToInt(totals.carbs)} g`} />
        <StatCard
          title="当天体重"
          value={weight != null ? `${weight} kg` : "--"}
          description="当天未记录则显示为空"
        />
      </section>

      <Card className="space-y-4">
        <div>
          <p className="text-sm text-muted">餐次明细</p>
          <p className="mt-2 text-lg font-semibold text-foreground">
            过去每天的饮食记录
          </p>
        </div>

        {logs.length > 0 ? (
          <div className="space-y-4">
            {mealTypeOptions.map((meal) => {
              const items = logs.filter((item) => item.meal_type === meal.value);

              return (
                <div key={meal.value} className="rounded-2xl bg-canvas/70 p-4">
                  <p className="font-semibold text-foreground">{meal.label}</p>
                  {items.length > 0 ? (
                    <div className="mt-3 space-y-3">
                      {items.map((log) => (
                        <div
                          key={log.id}
                          className="rounded-2xl border border-line bg-white p-4"
                        >
                          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                            <div>
                              <p className="font-medium text-foreground">
                                {log.displayName}
                              </p>
                              <p className="mt-1 text-sm text-muted">
                                {log.amount} × {log.unitLabel} · {formatTime(log.logged_at)}
                              </p>
                              {log.note ? (
                                <p className="mt-1 text-sm text-muted">{log.note}</p>
                              ) : null}
                            </div>
                            <div className="text-sm text-muted">
                              热量 {roundToInt(log.calories_snapshot * log.amount)} kcal · 蛋白{" "}
                              {roundToInt(log.protein_snapshot * log.amount)} g
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-muted">这个餐次没有记录。</p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="这一天没有历史记录"
            description="切换到其他日期看看，或先去记录页补充饮食和体重数据。"
          />
        )}
      </Card>
    </div>
  );
}
