"use client";

import { useDeferredValue, useEffect, useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { LoadingBlock } from "@/components/ui/loading-block";
import {
  createFoodItem,
  deleteFoodItem,
  fetchFoodCatalog,
  toggleFoodFavorite
} from "@/lib/data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { FoodCatalogItem, FoodFormValues } from "@/lib/types";
import { formatCalories, roundToSingle } from "@/lib/utils";
import { usePageGuard } from "@/hooks/use-page-guard";

export function FoodsManager() {
  const { user, profile, loading, configError } = usePageGuard({
    requireProfile: true
  });
  const [foods, setFoods] = useState<FoodCatalogItem[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "favorites" | "custom">("all");
  const deferredSearch = useDeferredValue(search);
  const [formValues, setFormValues] = useState<FoodFormValues>({
    name: "",
    unit: "100g",
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0
  });
  const [pageLoading, setPageLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  async function loadFoods() {
    if (!user) {
      return;
    }

    setPageLoading(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const data = await fetchFoodCatalog(supabase, user.id);
      setFoods(data);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "读取食物库失败。");
    } finally {
      setPageLoading(false);
    }
  }

  useEffect(() => {
    if (!loading && user && profile) {
      void loadFoods();
    }
  }, [loading, profile, user]);

  async function handleCreateFood(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user) {
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const supabase = getSupabaseBrowserClient();
      await createFoodItem(supabase, user.id, formValues);
      setFormValues({
        name: "",
        unit: "100g",
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0
      });
      await loadFoods();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "新增食物失败。");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleFavorite(food: FoodCatalogItem) {
    if (!user) {
      return;
    }

    try {
      const supabase = getSupabaseBrowserClient();
      await toggleFoodFavorite(supabase, user.id, food);
      await loadFoods();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "收藏操作失败。");
    }
  }

  async function handleDeleteFood(food: FoodCatalogItem) {
    if (!user || food.source !== "custom") {
      return;
    }

    try {
      const supabase = getSupabaseBrowserClient();
      await deleteFoodItem(supabase, user.id, food.id);
      await loadFoods();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "删除食物失败。");
    }
  }

  const filteredFoods = foods.filter((food) => {
    const matchesText =
      food.name.toLowerCase().includes(deferredSearch.toLowerCase()) ||
      food.unit.toLowerCase().includes(deferredSearch.toLowerCase());
    const matchesFilter =
      filter === "all"
        ? true
        : filter === "favorites"
          ? food.resolvedFavorite
          : food.source === "custom";

    return matchesText && matchesFilter;
  });

  if (loading || pageLoading) {
    return <LoadingBlock label="正在加载食物库..." />;
  }

  if (configError) {
    return <Card>{configError}</Card>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="食物管理"
        description="内置常见中国饮食食物，也支持你自己补充常吃项目并收藏常用食物。"
      />

      {message ? (
        <div className="rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
        <Card>
          <div>
            <p className="text-sm text-muted">新增自定义食物</p>
            <p className="mt-2 text-lg font-semibold text-foreground">
              常吃但库里没有的食物可以手动补充
            </p>
          </div>

          <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={handleCreateFood}>
            <label className="space-y-2 md:col-span-2">
              <span className="text-sm font-medium">食物名称</span>
              <Input
                required
                value={formValues.name}
                placeholder="例如：全家鸡肉饭团"
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    name: event.target.value
                  }))
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">单位</span>
              <Input
                required
                value={formValues.unit}
                placeholder="100g / 1个 / 1份"
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    unit: event.target.value
                  }))
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">热量（kcal）</span>
              <Input
                required
                min={0}
                step="0.1"
                type="number"
                value={formValues.calories}
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    calories: Number(event.target.value)
                  }))
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">蛋白（g）</span>
              <Input
                min={0}
                step="0.1"
                type="number"
                value={formValues.protein}
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    protein: Number(event.target.value)
                  }))
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">碳水（g）</span>
              <Input
                min={0}
                step="0.1"
                type="number"
                value={formValues.carbs}
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    carbs: Number(event.target.value)
                  }))
                }
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium">脂肪（g）</span>
              <Input
                min={0}
                step="0.1"
                type="number"
                value={formValues.fat}
                onChange={(event) =>
                  setFormValues((current) => ({
                    ...current,
                    fat: Number(event.target.value)
                  }))
                }
              />
            </label>

            <div className="md:col-span-2">
              <Button disabled={submitting}>
                {submitting ? "保存中..." : "添加到我的食物库"}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm text-muted">食物列表</p>
              <p className="mt-2 text-lg font-semibold text-foreground">
                搜索、收藏、快速筛选
              </p>
            </div>
            <Input
              className="md:max-w-xs"
              value={search}
              placeholder="搜索食物名称或单位"
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { key: "all", label: "全部" },
              { key: "favorites", label: "收藏" },
              { key: "custom", label: "我的食物" }
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                className={`rounded-full px-4 py-2 text-sm ${
                  filter === item.key
                    ? "bg-primary text-white"
                    : "bg-canvas text-muted"
                }`}
                onClick={() =>
                  setFilter(item.key as "all" | "favorites" | "custom")
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredFoods.length > 0 ? (
              filteredFoods.map((food) => (
                <div
                  key={food.id}
                  className="grid gap-3 rounded-2xl border border-line bg-canvas/70 p-4 md:grid-cols-[1fr_auto]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-semibold text-foreground">
                        {food.name}
                      </p>
                      <span className="rounded-full bg-white px-2 py-1 text-xs text-muted">
                        {food.source === "builtin" ? "内置" : "自定义"}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-muted">
                      {food.unit} · {formatCalories(food.calories)} · 蛋白{" "}
                      {roundToSingle(food.protein)}g · 碳水 {roundToSingle(food.carbs)}g
                      · 脂肪 {roundToSingle(food.fat)}g
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 md:justify-end">
                    <Button
                      type="button"
                      variant={food.resolvedFavorite ? "primary" : "secondary"}
                      onClick={() => void handleToggleFavorite(food)}
                    >
                      {food.resolvedFavorite ? "已收藏" : "收藏"}
                    </Button>
                    {food.source === "custom" ? (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => void handleDeleteFood(food)}
                      >
                        删除
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="没有匹配的食物"
                description="试试换个关键词，或者在左侧添加一个新的自定义食物。"
              />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
