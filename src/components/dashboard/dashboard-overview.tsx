"use client";

import { useEffect, useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { useAuth } from "@/components/providers/supabase-auth-provider";
import { MealDistributionChart } from "@/components/dashboard/meal-distribution-chart";
import { StatusInsights } from "@/components/dashboard/status-insights";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingBlock } from "@/components/ui/loading-block";
import { StatCard } from "@/components/ui/stat-card";
import { calculateDailyTotals, buildMealDistribution } from "@/lib/calculations";
import { fetchMealLogsByDate, fetchWeightLogs } from "@/lib/data";
import { buildGainStatus } from "@/lib/status";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { MealLogWithFood, WeightLog } from "@/lib/types";
import {
  formatCalories,
  formatKg,
  roundToInt,
  todayInputValue,
  toNumber
} from "@/lib/utils";
import { usePageGuard } from "@/hooks/use-page-guard";

export function DashboardOverview() {
  const { user, profile, loading, configError } = usePageGuard({
    requireProfile: true
  });
  const { profile: authProfile } = useAuth();
  const [mealLogs, setMealLogs] = useState<MealLogWithFood[]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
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
        const [todayLogs, recentWeightLogs] = await Promise.all([
          fetchMealLogsByDate(supabase, user.id, todayInputValue()),
          fetchWeightLogs(supabase, user.id, 45)
        ]);

        setMealLogs(todayLogs);
        setWeightLogs(recentWeightLogs);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "读取首页数据失败。");
      } finally {
        setPageLoading(false);
      }
    }

    if (!loading && user && profile) {
      void load();
    }
  }, [loading, profile, user]);

  if (loading || pageLoading) {
    return <LoadingBlock label="正在加载首页数据..." />;
  }

  if (configError) {
    return <Card>{configError}</Card>;
  }

  if (!profile) {
    return null;
  }

  const totals = calculateDailyTotals(mealLogs);
  const remainingCalories = Math.max(profile.calorie_target - totals.calories, 0);
  const latestWeight = weightLogs.at(-1)?.weight_kg ?? authProfile?.current_weight_kg ?? null;
  const hasBreakfast = mealLogs.some((log) => log.meal_type === "breakfast");
  const mealDistribution = buildMealDistribution(mealLogs);
  const status = buildGainStatus({
    calorieTarget: toNumber(profile.calorie_target),
    caloriesConsumed: totals.calories,
    proteinTarget: toNumber(profile.protein_target),
    proteinConsumed: totals.protein,
    hasBreakfast,
    weightLogs,
    now: new Date()
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="今日仪表盘"
        description="把今天最重要的增重数据放在第一屏，打开就能看到目标、差值和趋势。"
      />

      {message ? (
        <div className="rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="今日目标热量"
          value={formatCalories(profile.calorie_target)}
          description={`当前目标体重 ${profile.target_weight_kg} kg`}
        />
        <StatCard
          title="当前已摄入"
          value={formatCalories(totals.calories)}
          description={`达成率 ${roundToInt(status.calorieRate * 100)}%`}
          tone={status.calorieRate >= 1 ? "success" : "default"}
        />
        <StatCard
          title="还差多少热量"
          value={formatCalories(remainingCalories)}
          description="优先把剩余热量分配给正餐和加餐"
          tone={remainingCalories === 0 ? "success" : "warning"}
        />
        <StatCard
          title="蛋白目标 / 已摄入"
          value={`${roundToInt(profile.protein_target)} / ${roundToInt(totals.protein)} g`}
          description={`达成率 ${roundToInt(status.proteinRate * 100)}%`}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted">各餐热量分布</p>
              <p className="mt-2 text-lg font-semibold text-foreground">
                今天每一餐大概吃了多少
              </p>
            </div>
            <div className="rounded-2xl bg-canvas px-4 py-3 text-right">
              <p className="text-sm text-muted">今日早餐状态</p>
              <p className="mt-1 text-base font-semibold text-foreground">
                {hasBreakfast ? "已记录早餐" : "未记录早餐"}
              </p>
            </div>
          </div>

          {mealLogs.length > 0 ? (
            <>
              <MealDistributionChart data={mealDistribution} />
              <div className="grid gap-3 md:grid-cols-4">
                {mealDistribution.map((item) => (
                  <div key={item.mealType} className="rounded-2xl bg-canvas p-4">
                    <p className="text-sm text-muted">{item.label}</p>
                    <p className="mt-1 font-display text-2xl font-semibold">
                      {item.calories}
                    </p>
                    <p className="text-sm text-muted">kcal</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              title="今天还没有饮食记录"
              description="从记录页添加第一餐后，这里会自动汇总热量、蛋白和餐次分布。"
            />
          )}
        </Card>

        <div className="space-y-6">
          <Card className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
            <div className="rounded-2xl bg-canvas p-4">
              <p className="text-sm text-muted">最近一次体重</p>
              <p className="mt-1 font-display text-3xl font-semibold text-foreground">
                {formatKg(latestWeight)}
              </p>
            </div>
            <div className="rounded-2xl bg-canvas p-4">
              <p className="text-sm text-muted">今日蛋白已摄入</p>
              <p className="mt-1 font-display text-3xl font-semibold text-foreground">
                {roundToInt(totals.protein)} g
              </p>
            </div>
          </Card>

          <StatusInsights status={status} />
        </div>
      </section>
    </div>
  );
}
