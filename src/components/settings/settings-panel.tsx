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

export function SettingsPanel() {
  const router = useRouter();
  const { user, profile, loading, configError } = usePageGuard({
    requireProfile: true
  });
  const { refreshProfile, signOut } = useAuth();
  const [formValues, setFormValues] = useState<ProfileFormValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (profile) {
      setFormValues({
        heightCm: profile.height_cm,
        currentWeightKg: profile.current_weight_kg,
        targetWeightKg: profile.target_weight_kg,
        age: profile.age,
        sex: profile.sex,
        activityLevel: profile.activity_level,
        gainRateGoal: profile.gain_rate_goal as 0.25 | 0.5 | 0.75
      });
    }
  }, [profile]);

  if (loading || !formValues) {
    return <LoadingBlock label="正在加载设置..." />;
  }

  if (configError) {
    return <Card>{configError}</Card>;
  }

  const preview = calculateTargets(formValues);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) {
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const supabase = getSupabaseBrowserClient();
      await upsertUserProfile(supabase, user.id, formValues);
      await refreshProfile();
      setMessage("设置已更新。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "保存设置失败。");
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOut();
      router.replace("/login");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "退出登录失败。");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="设置"
        description="修改基础资料、更新增重速度和每日目标，也可以在这里退出登录。"
      />

      {message ? (
        <div className="rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1fr_0.8fr]">
        <Card>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <label className="space-y-2">
              <span className="text-sm font-medium">身高（cm）</span>
              <Input
                required
                type="number"
                value={formValues.heightCm}
                onChange={(event) =>
                  setFormValues((current) =>
                    current
                      ? { ...current, heightCm: Number(event.target.value) }
                      : current
                  )
                }
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium">当前体重（kg）</span>
              <Input
                required
                step="0.1"
                type="number"
                value={formValues.currentWeightKg}
                onChange={(event) =>
                  setFormValues((current) =>
                    current
                      ? { ...current, currentWeightKg: Number(event.target.value) }
                      : current
                  )
                }
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium">目标体重（kg）</span>
              <Input
                required
                step="0.1"
                type="number"
                value={formValues.targetWeightKg}
                onChange={(event) =>
                  setFormValues((current) =>
                    current
                      ? { ...current, targetWeightKg: Number(event.target.value) }
                      : current
                  )
                }
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium">年龄</span>
              <Input
                type="number"
                value={formValues.age ?? ""}
                onChange={(event) =>
                  setFormValues((current) =>
                    current
                      ? {
                          ...current,
                          age: event.target.value ? Number(event.target.value) : null
                        }
                      : current
                  )
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">性别</span>
              <select
                className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm"
                value={formValues.sex ?? "unspecified"}
                onChange={(event) =>
                  setFormValues((current) =>
                    current
                      ? {
                          ...current,
                          sex:
                            event.target.value === "unspecified"
                              ? null
                              : (event.target.value as Sex)
                        }
                      : current
                  )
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
                value={formValues.activityLevel}
                onChange={(event) =>
                  setFormValues((current) =>
                    current
                      ? {
                          ...current,
                          activityLevel: event.target.value as ProfileFormValues["activityLevel"]
                        }
                      : current
                  )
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
                {gainRateOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`rounded-2xl border px-4 py-4 text-left ${
                      formValues.gainRateGoal === option.value
                        ? "border-primary bg-primary/10"
                        : "border-line bg-canvas"
                    }`}
                    onClick={() =>
                      setFormValues((current) =>
                        current ? { ...current, gainRateGoal: option.value } : current
                      )
                    }
                  >
                    <p className="font-medium text-foreground">{option.label}</p>
                  </button>
                ))}
              </div>
            </label>

            <div className="md:col-span-2 flex flex-wrap gap-3">
              <Button disabled={saving}>{saving ? "保存中..." : "保存设置"}</Button>
              <Button type="button" variant="ghost" onClick={() => void handleSignOut()}>
                退出登录
              </Button>
            </div>
          </form>
        </Card>

        <Card className="space-y-4">
          <div>
            <p className="text-sm text-muted">当前估算目标</p>
            <p className="mt-2 text-lg font-semibold text-foreground">
              保存前实时预览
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
              <p className="text-sm text-muted">推荐每日热量</p>
              <p className="mt-1 font-display text-3xl font-semibold text-primary">
                {preview.calorieTarget} kcal
              </p>
            </div>
            <div className="rounded-2xl bg-accent/10 p-4">
              <p className="text-sm text-muted">推荐每日蛋白</p>
              <p className="mt-1 font-display text-3xl font-semibold">
                {preview.proteinTarget} g
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
