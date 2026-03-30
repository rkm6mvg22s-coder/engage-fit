"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/providers/supabase-auth-provider";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LoadingBlock } from "@/components/ui/loading-block";
import {
  activityLevelOptions,
  gainRateOptions,
  sexOptions
} from "@/lib/constants";
import { calculateTargets } from "@/lib/calculations";
import { upsertUserProfile } from "@/lib/data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ProfileFormValues, Sex } from "@/lib/types";
import { usePageGuard } from "@/hooks/use-page-guard";

export function OnboardingForm() {
  const router = useRouter();
  const { refreshProfile, profile } = useAuth();
  const { user, loading, configError } = usePageGuard();
  const [values, setValues] = useState<ProfileFormValues>({
    heightCm: 175,
    currentWeightKg: 60,
    targetWeightKg: 68,
    age: 25,
    sex: null,
    activityLevel: "medium",
    gainRateGoal: 0.5
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!loading && profile) {
      router.replace("/");
    }
  }, [loading, profile, router]);

  const preview = calculateTargets(values);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) {
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const supabase = getSupabaseBrowserClient();
      await upsertUserProfile(supabase, user.id, values);
      await refreshProfile();
      router.replace("/");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "保存资料失败。");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingBlock label="正在加载资料页..." />;
  }

  if (configError) {
    return <Card>{configError}</Card>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="首次资料填写"
        description="输入你的基础信息后，系统会估算基础代谢、维持热量、每日增重热量目标和蛋白目标。"
      />

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <label className="space-y-2">
              <span className="text-sm font-medium">身高（cm）</span>
              <Input
                required
                min={100}
                max={250}
                type="number"
                value={values.heightCm}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    heightCm: Number(event.target.value)
                  }))
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">当前体重（kg）</span>
              <Input
                required
                min={30}
                max={200}
                step="0.1"
                type="number"
                value={values.currentWeightKg}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    currentWeightKg: Number(event.target.value)
                  }))
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">目标体重（kg）</span>
              <Input
                required
                min={30}
                max={200}
                step="0.1"
                type="number"
                value={values.targetWeightKg}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    targetWeightKg: Number(event.target.value)
                  }))
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">年龄（可选）</span>
              <Input
                min={10}
                max={99}
                type="number"
                value={values.age ?? ""}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    age: event.target.value ? Number(event.target.value) : null
                  }))
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">性别（可选）</span>
              <select
                className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm"
                value={values.sex ?? "unspecified"}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    sex:
                      event.target.value === "unspecified"
                        ? null
                        : (event.target.value as Sex)
                  }))
                }
              >
                {sexOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">活动水平</span>
              <select
                className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm"
                value={values.activityLevel}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    activityLevel: event.target.value as ProfileFormValues["activityLevel"]
                  }))
                }
              >
                {activityLevelOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label} · {option.description}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-2 md:col-span-2">
              <span className="text-sm font-medium">目标增重速度</span>
              <div className="grid gap-3 md:grid-cols-3">
                {gainRateOptions.map((option) => {
                  const active = values.gainRateGoal === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={`rounded-2xl border px-4 py-4 text-left ${
                        active
                          ? "border-primary bg-primary/10"
                          : "border-line bg-canvas"
                      }`}
                      onClick={() =>
                        setValues((current) => ({
                          ...current,
                          gainRateGoal: option.value
                        }))
                      }
                    >
                      <p className="font-medium text-foreground">{option.label}</p>
                      <p className="mt-1 text-sm text-muted">
                        {option.value === 0.25 && "更稳妥，适合慢慢提高食量"}
                        {option.value === 0.5 && "标准增重节奏，MVP 默认值"}
                        {option.value === 0.75 && "进度更快，需更主动补足热量"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </label>

            <div className="md:col-span-2">
              <Button disabled={submitting}>
                {submitting ? "保存中..." : "完成设置并进入首页"}
              </Button>
              {message ? (
                <p className="mt-3 text-sm text-danger">{message}</p>
              ) : null}
            </div>
          </form>
        </Card>

        <Card className="space-y-4">
          <div>
            <p className="text-sm text-muted">估算结果</p>
            <p className="mt-2 text-lg font-semibold text-foreground">
              根据当前资料生成的建议目标
            </p>
          </div>

          <div className="grid gap-3">
            <div className="rounded-2xl bg-canvas p-4">
              <p className="text-sm text-muted">基础代谢</p>
              <p className="mt-1 font-display text-3xl font-semibold">
                {preview.bmr} kcal
              </p>
            </div>
            <div className="rounded-2xl bg-canvas p-4">
              <p className="text-sm text-muted">维持热量</p>
              <p className="mt-1 font-display text-3xl font-semibold">
                {preview.maintenanceCalories} kcal
              </p>
            </div>
            <div className="rounded-2xl bg-primary/10 p-4">
              <p className="text-sm text-muted">推荐每日摄入热量</p>
              <p className="mt-1 font-display text-3xl font-semibold text-primary">
                {preview.calorieTarget} kcal
              </p>
            </div>
            <div className="rounded-2xl bg-accent/10 p-4">
              <p className="text-sm text-muted">推荐每日蛋白目标</p>
              <p className="mt-1 font-display text-3xl font-semibold text-foreground">
                {preview.proteinTarget} g
              </p>
            </div>
          </div>

          <p className="text-sm leading-6 text-muted">
            公式采用简化的 Mifflin-St Jeor + 活动系数 + 增重热量盈余，重点是易理解、易维护，适合 MVP。
          </p>
        </Card>
      </div>
    </div>
  );
}
