"use client";

import { useDeferredValue, useEffect, useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { LoadingBlock } from "@/components/ui/loading-block";
import { StatCard } from "@/components/ui/stat-card";
import { mealTypeOptions } from "@/lib/constants";
import { calculateDailyTotals } from "@/lib/calculations";
import {
  copyPreviousDayLogs,
  deleteMealLog,
  fetchFoodCatalog,
  fetchMealLogsByDate,
  saveMealLog
} from "@/lib/data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { FoodCatalogItem, MealLogFormValues, MealLogWithFood } from "@/lib/types";
import {
  formatCalories,
  formatDateLabel,
  formatDateTimeInput,
  formatTime,
  nowDateTimeInputValue,
  roundToInt,
  todayInputValue
} from "@/lib/utils";
import { usePageGuard } from "@/hooks/use-page-guard";

function defaultLoggedAtForDate(dateInput: string) {
  const now = new Date();
  const target = new Date(`${dateInput}T00:00:00`);
  target.setHours(now.getHours(), now.getMinutes(), 0, 0);
  return formatDateTimeInput(target);
}

export function MealLogManager() {
  const { user, profile, loading, configError } = usePageGuard({
    requireProfile: true
  });
  const [selectedDate, setSelectedDate] = useState(todayInputValue());
  const [foods, setFoods] = useState<FoodCatalogItem[]>([]);
  const [logs, setLogs] = useState<MealLogWithFood[]>([]);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [pageLoading, setPageLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [formValues, setFormValues] = useState<MealLogFormValues>({
    foodItemId: "",
    amount: 1,
    mealType: "breakfast",
    loggedAt: nowDateTimeInputValue(),
    note: ""
  });

  async function loadCatalog() {
    if (!user) {
      return;
    }

    const supabase = getSupabaseBrowserClient();
    const catalog = await fetchFoodCatalog(supabase, user.id);
    setFoods(catalog);
    setFormValues((current) => ({
      ...current,
      foodItemId: current.foodItemId || catalog[0]?.id || ""
    }));
  }

  async function loadLogs(dateInput: string) {
    if (!user) {
      return;
    }

    const supabase = getSupabaseBrowserClient();
    const data = await fetchMealLogsByDate(supabase, user.id, dateInput);
    setLogs(data);
  }

  useEffect(() => {
    async function load() {
      if (!user) {
        return;
      }

      setPageLoading(true);
      setMessage("");

      try {
        await Promise.all([loadCatalog(), loadLogs(selectedDate)]);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "读取饮食记录失败。");
      } finally {
        setPageLoading(false);
      }
    }

    if (!loading && user && profile) {
      void load();
    }
  }, [loading, profile, selectedDate, user]);

  useEffect(() => {
    setFormValues((current) => ({
      ...current,
      loggedAt: defaultLoggedAtForDate(selectedDate)
    }));
  }, [selectedDate]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) {
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const supabase = getSupabaseBrowserClient();
      await saveMealLog(supabase, user.id, {
        ...formValues,
        loggedAt: new Date(formValues.loggedAt).toISOString()
      });

      setFormValues({
        foodItemId: formValues.foodItemId,
        amount: 1,
        mealType: formValues.mealType,
        loggedAt: defaultLoggedAtForDate(selectedDate),
        note: ""
      });
      await loadLogs(selectedDate);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "保存饮食记录失败。");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickAdd(food: FoodCatalogItem) {
    if (!user) {
      return;
    }

    try {
      const supabase = getSupabaseBrowserClient();
      await saveMealLog(supabase, user.id, {
        foodItemId: food.id,
        amount: 1,
        mealType: formValues.mealType,
        loggedAt: new Date(defaultLoggedAtForDate(selectedDate)).toISOString(),
        note: ""
      });
      await loadLogs(selectedDate);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "快捷添加失败。");
    }
  }

  async function handleCopyYesterday() {
    if (!user) {
      return;
    }

    try {
      const supabase = getSupabaseBrowserClient();
      const copied = await copyPreviousDayLogs(supabase, user.id, selectedDate);
      setMessage(copied > 0 ? `已复制昨天的 ${copied} 条记录。` : "昨天没有可复制的记录。");
      await loadLogs(selectedDate);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "复制昨天记录失败。");
    }
  }

  function handleEdit(log: MealLogWithFood) {
    setFormValues({
      logId: log.id,
      foodItemId:
        log.food_item_id ?? foods.find((item) => item.name === log.displayName)?.id ?? "",
      amount: log.amount,
      mealType: log.meal_type,
      loggedAt: formatDateTimeInput(log.logged_at),
      note: log.note ?? ""
    });
  }

  async function handleDelete(logId: string) {
    if (!user) {
      return;
    }

    try {
      const supabase = getSupabaseBrowserClient();
      await deleteMealLog(supabase, user.id, logId);
      await loadLogs(selectedDate);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "删除记录失败。");
    }
  }

  const filteredFoods = foods.filter((food) =>
    food.name.toLowerCase().includes(deferredSearch.toLowerCase())
  );
  const selectableFoods = filteredFoods.length > 0 ? filteredFoods : foods;
  const favoriteFoods = foods.filter((food) => food.resolvedFavorite).slice(0, 8);
  const totals = calculateDailyTotals(logs);
  const remainingCalories = Math.max((profile?.calorie_target ?? 0) - totals.calories, 0);
  const groupedLogs = {
    breakfast: logs.filter((item) => item.meal_type === "breakfast"),
    lunch: logs.filter((item) => item.meal_type === "lunch"),
    dinner: logs.filter((item) => item.meal_type === "dinner"),
    snack: logs.filter((item) => item.meal_type === "snack")
  };

  if (loading || pageLoading) {
    return <LoadingBlock label="正在加载饮食记录页..." />;
  }

  if (configError) {
    return <Card>{configError}</Card>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="饮食记录"
        description="快速记录今天吃了什么，系统会自动累计总热量、蛋白、碳水和脂肪。"
        action={
          <Button type="button" variant="secondary" onClick={() => void handleCopyYesterday()}>
            复制昨天到今天
          </Button>
        }
      />

      {message ? (
        <div className="rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard title="日期" value={formatDateLabel(selectedDate, "M月d日")} />
        <StatCard title="总热量" value={formatCalories(totals.calories)} />
        <StatCard title="总蛋白" value={`${roundToInt(totals.protein)} g`} />
        <StatCard title="今日差值" value={formatCalories(remainingCalories)} />
      </section>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card className="space-y-4">
          <div>
            <p className="text-sm text-muted">添加记录</p>
            <p className="mt-2 text-lg font-semibold text-foreground">
              少一步操作，记录更容易坚持
            </p>
          </div>

          <label className="block space-y-2">
            <span className="text-sm font-medium">记录日期</span>
            <Input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
          </label>

          {favoriteFoods.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">常用食物快捷添加</p>
              <div className="flex flex-wrap gap-2">
                {favoriteFoods.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    className="rounded-full bg-canvas px-4 py-2 text-sm text-foreground"
                    onClick={() => void handleQuickAdd(food)}
                  >
                    + {food.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {foods.length === 0 ? (
            <EmptyState
              title="还没有可用食物"
              description="请先执行 seed.sql 导入内置食物，或去食物管理页添加一个自定义食物。"
            />
          ) : (
            <form className="space-y-4" onSubmit={handleSubmit}>
              <label className="block space-y-2">
                <span className="text-sm font-medium">搜索食物</span>
                <Input
                  value={search}
                  placeholder="搜索米饭、鸡胸肉、牛奶..."
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>

              <label className="block space-y-2">
                <span className="text-sm font-medium">选择食物</span>
                <select
                  required
                  className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm"
                  value={formValues.foodItemId}
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      foodItemId: event.target.value
                    }))
                  }
                >
                  {selectableFoods.map((food) => (
                    <option key={food.id} value={food.id}>
                      {food.name} · {food.unit} · {food.calories} kcal
                    </option>
                  ))}
                </select>
                {filteredFoods.length === 0 && search ? (
                  <p className="text-sm text-muted">
                    当前搜索没有精确匹配，已回退显示全部食物。
                  </p>
                ) : null}
              </label>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-2">
                  <span className="text-sm font-medium">餐次</span>
                  <select
                    className="h-11 w-full rounded-xl border border-line bg-white px-3 text-sm"
                    value={formValues.mealType}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        mealType: event.target.value as MealLogFormValues["mealType"]
                      }))
                    }
                  >
                    {mealTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-2">
                  <span className="text-sm font-medium">数量</span>
                  <Input
                    required
                    min={0.1}
                    step="0.1"
                    type="number"
                    value={formValues.amount}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        amount: Number(event.target.value)
                      }))
                    }
                  />
                </label>
              </div>

              <label className="block space-y-2">
                <span className="text-sm font-medium">时间</span>
                <Input
                  required
                  type="datetime-local"
                  value={formValues.loggedAt}
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      loggedAt: event.target.value
                    }))
                  }
                />
              </label>

              <label className="block space-y-2">
                <span className="text-sm font-medium">备注（可选）</span>
                <textarea
                  className="min-h-24 w-full rounded-xl border border-line bg-white px-3 py-3 text-sm"
                  value={formValues.note}
                  placeholder="例如：训练后加餐、公司食堂、外卖等"
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      note: event.target.value
                    }))
                  }
                />
              </label>

              <div className="flex flex-wrap gap-3">
                <Button disabled={submitting}>
                  {submitting
                    ? "保存中..."
                    : formValues.logId
                      ? "更新这条记录"
                      : "添加饮食记录"}
                </Button>
                {formValues.logId ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      setFormValues({
                        foodItemId: foods[0]?.id ?? "",
                        amount: 1,
                        mealType: "breakfast",
                        loggedAt: defaultLoggedAtForDate(selectedDate),
                        note: ""
                      })
                    }
                  >
                    取消编辑
                  </Button>
                ) : null}
              </div>
            </form>
          )}
        </Card>

        <Card className="space-y-4">
          <div>
            <p className="text-sm text-muted">当天明细</p>
            <p className="mt-2 text-lg font-semibold text-foreground">
              {formatDateLabel(selectedDate, "M月d日")} 的饮食记录
            </p>
          </div>

          {logs.length > 0 ? (
            <div className="space-y-4">
              {mealTypeOptions.map((meal) => {
                const items = groupedLogs[meal.value];

                return (
                  <div key={meal.value} className="rounded-2xl bg-canvas/70 p-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-foreground">{meal.label}</p>
                      <p className="text-sm text-muted">{items.length} 条</p>
                    </div>

                    {items.length > 0 ? (
                      <div className="mt-3 space-y-3">
                        {items.map((log) => (
                          <div
                            key={log.id}
                            className="rounded-2xl border border-line bg-white p-4"
                          >
                            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                              <div>
                                <p className="font-medium text-foreground">
                                  {log.displayName}
                                </p>
                                <p className="mt-1 text-sm text-muted">
                                  {log.amount} × {log.unitLabel} · {formatTime(log.logged_at)}
                                </p>
                                <p className="mt-1 text-sm text-muted">
                                  热量 {roundToInt(log.calories_snapshot * log.amount)} kcal · 蛋白{" "}
                                  {roundToInt(log.protein_snapshot * log.amount)} g
                                </p>
                                {log.note ? (
                                  <p className="mt-1 text-sm text-muted">{log.note}</p>
                                ) : null}
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  type="button"
                                  variant="secondary"
                                  onClick={() => handleEdit(log)}
                                >
                                  编辑
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  onClick={() => void handleDelete(log.id)}
                                >
                                  删除
                                </Button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-muted">
                        这个餐次还没有记录。
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="这一天还没有饮食记录"
              description="先添加一条早餐、午餐、晚餐或加餐记录，系统会自动累计总热量和营养。"
            />
          )}
        </Card>
      </div>
    </div>
  );
}
