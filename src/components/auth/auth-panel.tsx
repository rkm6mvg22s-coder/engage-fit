"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/providers/supabase-auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LoadingBlock } from "@/components/ui/loading-block";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { usePageGuard } from "@/hooks/use-page-guard";

export function AuthPanel() {
  const router = useRouter();
  const { loading, configError } = usePageGuard({ guestOnly: true });
  const { supabaseReady } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!supabaseReady) {
      setMessage("请先配置 Supabase 环境变量。");
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const supabase = getSupabaseBrowserClient();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) {
          throw error;
        }

        router.replace("/");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password
        });

        if (error) {
          throw error;
        }

        setMessage("注册成功。若项目开启邮件确认，请先完成邮箱验证后再登录。");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "登录失败，请稍后重试。");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex min-h-screen max-w-4xl items-center px-4 py-10">
        <LoadingBlock label="正在检查登录状态..." />
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl items-center px-4 py-10">
      <div className="grid w-full gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="bg-gradient-to-br from-primary/12 via-white to-accent/10 p-8 md:p-10">
          <p className="text-sm uppercase tracking-[0.2em] text-primary">GainLog</p>
          <h1 className="mt-5 text-4xl font-semibold text-foreground md:text-5xl">
            用最少步骤记录饮食，专注把体重稳稳吃上去。
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted">
            这是一个面向个人使用的增重追踪 MVP。你可以记录饮食、统计营养、跟踪体重趋势，并随时看到今天离目标还差多少。
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-line bg-white/70 p-4">
              <p className="text-sm text-muted">今日核心</p>
              <p className="mt-2 font-display text-2xl font-semibold">热量差值</p>
            </div>
            <div className="rounded-2xl border border-line bg-white/70 p-4">
              <p className="text-sm text-muted">饮食结构</p>
              <p className="mt-2 font-display text-2xl font-semibold">蛋白 / 碳水 / 脂肪</p>
            </div>
            <div className="rounded-2xl border border-line bg-white/70 p-4">
              <p className="text-sm text-muted">趋势提醒</p>
              <p className="mt-2 font-display text-2xl font-semibold">体重停滞判断</p>
            </div>
          </div>
        </Card>

        <Card className="p-8">
          <div className="flex items-center gap-2 rounded-full bg-canvas p-1 text-sm">
            <button
              type="button"
              className={`flex-1 rounded-full px-4 py-2 ${
                mode === "login" ? "bg-white text-foreground shadow-sm" : "text-muted"
              }`}
              onClick={() => setMode("login")}
            >
              登录
            </button>
            <button
              type="button"
              className={`flex-1 rounded-full px-4 py-2 ${
                mode === "signup" ? "bg-white text-foreground shadow-sm" : "text-muted"
              }`}
              onClick={() => setMode("signup")}
            >
              注册
            </button>
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-foreground">邮箱</span>
              <Input
                required
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-foreground">密码</span>
              <Input
                required
                type="password"
                minLength={6}
                placeholder="至少 6 位"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>

            <Button className="w-full" disabled={submitting}>
              {submitting ? "提交中..." : mode === "login" ? "登录 GainLog" : "创建账号"}
            </Button>
          </form>

          <div className="mt-4 space-y-2 text-sm text-muted">
            <p>默认使用 Supabase 邮箱密码鉴权。</p>
            <p>首次登录后会进入资料填写页，自动生成每日热量目标。</p>
          </div>

          {configError || message ? (
            <p className="mt-4 rounded-xl bg-warning/10 px-4 py-3 text-sm text-foreground">
              {configError ?? message}
            </p>
          ) : null}
        </Card>
      </div>
    </main>
  );
}
