"use client";

import { useEffect, useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { LoadingBlock } from "@/components/ui/loading-block";
import { StatCard } from "@/components/ui/stat-card";
import { calculateWeightSummary } from "@/lib/calculations";
import { deleteWeightLog, fetchWeightLogs, saveWeightLog } from "@/lib/data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { WeightTrendChart } from "@/components/weight/weight-trend-chart";
import { useAuth } from "@/components/providers/supabase-auth-provider";
import {
  formatDateTimeInput,
  formatShortDate,
  formatKg,
  nowDateTimeInputValue
} from "@/lib/utils";
import { usePageGuard } from "@/hooks/use-page-guard";
import type { WeightLog } from "@/lib/types";

export function WeightTrendPanel() {
  const { user, profile, loading, configError } = usePageGuard({
    requireProfile: true
  });
  const { refreshProfile } = useAuth();
  const [logs, setLogs] = useState<WeightLog[]>([]);
  const [pageLoading, setPageLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [weightKg, setWeightKg] = useState<number>(0);
  const [loggedAt, setLoggedAt] = useState(nowDateTimeInputValue());

  async function loadLogs() {
    if (!user) {
      return;
    }

    setPageLoading(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const data = await fetchWeightLogs(supabase, user.id, 90);
      setLogs(data);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "读取体重记录失败。");
    } finally {
      setPageLoading(false);
    }
  }

  useEffect(() => {
    if (!loading && user && profile) {
      setWeightKg(profile.current_weight_kg);
      void loadLogs();
    }
  }, [loading, profile, user]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) {
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const supabase = getSupabaseBrowserClient();
      await saveWeightLog(supabase, user.id, {
        weightKg,
        loggedAt: new Date(loggedAt).toISOString()
      });
      await Promise.all([loadLogs(), refreshProfile()]);
      setLoggedAt(nowDateTimeInputValue());
      setMessage("体重已保存。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "保存体重失败。");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(logId: string) {
    if (!user) {
      return;
    }

    try {
      const supabase = getSupabaseBrowserClient();
      await deleteWeightLog(supabase, user.id, logId);
      await Promise.all([loadLogs(), refreshProfile()]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "删除体重失败。");
    }
  }

  if (loading || pageLoading) {
    return <LoadingBlock label="正在加载体重趋势..." />;
  }

  if (configError) {
    return <Card>{configError}</Card>;
  }

  const summary = calculateWeightSummary(logs, profile?.target_weight_kg);
  const chartData = logs.map((item) => ({
    date: formatShortDate(item.logged_at).slice(5),
    weight: item.weight_kg
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="体重记录与趋势"
        description="记录每日晨起体重，观察最近 7 / 14 / 30 天变化，及时判断增重是否放缓。"
      />

      {message ? (
        <div className="rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <div>
            <p className="text-sm text-muted">记录体重</p>
            <p className="mt-2 text-lg font-semibold text-foreground">
              默认按当天晨起体重记录
            </p>
          </div>

          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <label className="block space-y-2">
              <span className="text-sm font-medium">体重（kg）</span>
              <Input
                required
                min={20}
                max={200}
                step="0.1"
                type="number"
                value={weightKg}
                onChange={(event) => setWeightKg(Number(event.target.value))}
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium">记录时间</span>
              <Input
                required
                type="datetime-local"
                value={loggedAt}
                onChange={(event) => setLoggedAt(event.target.value)}
              />
            </label>

            <Button disabled={submitting}>
              {submitting ? "保存中..." : "保存体重"}
            </Button>
          </form>
        </Card>

        <Card className="space-y-4">
          <div>
            <p className="text-sm text-muted">趋势图</p>
            <p className="mt-2 text-lg font-semibold text-foreground">
              最近体重变化
            </p>
          </div>

          <WeightTrendChart data={chartData} />
        </Card>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="最近体重" value={formatKg(logs.at(-1)?.weight_kg ?? null)} />
        <StatCard
          title="7 日平均体重"
          value={formatKg(summary.average7d)}
          description="近 7 条记录平均值"
        />
        <StatCard
          title="最近 7 / 14 / 30 天变化"
          value={`${summary.delta7d ?? "--"} / ${summary.delta14d ?? "--"} / ${summary.delta30d ?? "--"} kg`}
        />
        <StatCard
          title="与目标差距"
          value={summary.targetGap != null ? `${summary.targetGap} kg` : "--"}
          description="距离目标体重还差多少"
        />
      </section>

      <Card className="space-y-4">
        <div>
          <p className="text-sm text-muted">最近记录</p>
          <p className="mt-2 text-lg font-semibold text-foreground">
            近 10 条体重日志
          </p>
        </div>

        <div className="space-y-3">
          {logs.length > 0 ? (
            logs.slice(-10).reverse().map((log) => (
              <div
                key={log.id}
                className="flex flex-col gap-3 rounded-2xl border border-line bg-canvas/70 p-4 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="font-medium text-foreground">{log.weight_kg} kg</p>
                  <p className="mt-1 text-sm text-muted">
                    {formatDateTimeInput(log.logged_at).replace("T", " ")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => void handleDelete(log.id)}
                >
                  删除
                </Button>
              </div>
            ))
          ) : (
            <EmptyState
              title="还没有体重记录"
              description="先添加一条晨起体重，系统才会生成趋势图和变化统计。"
            />
          )}
        </div>
      </Card>
    </div>
  );
}
