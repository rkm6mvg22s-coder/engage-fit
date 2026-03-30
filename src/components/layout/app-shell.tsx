"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { useAuth } from "@/components/providers/supabase-auth-provider";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { Card } from "@/components/ui/card";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, profile } = useAuth();

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl gap-6 px-4 pb-28 pt-6 lg:px-6 lg:pb-10">
      <SidebarNav />
      <div className="min-w-0 flex-1 space-y-6">
        <Card className="flex items-center justify-between bg-gradient-to-r from-primary/12 via-accent/10 to-white">
          <div>
            <p className="text-sm text-muted">
              {pathname === "/onboarding"
                ? "首次设置"
                : profile
                  ? "目标正在推进中"
                  : "欢迎使用 GainLog"}
            </p>
            <p className="mt-1 text-lg font-semibold text-foreground">
              {profile
                ? `目标体重 ${profile.target_weight_kg} kg`
                : "先完成资料填写，系统会自动生成目标"}
            </p>
          </div>
          <div className="text-right text-sm text-muted">
            <p>{user?.email ?? "未登录"}</p>
            <p className="mt-1">个人版本地 MVP</p>
          </div>
        </Card>
        {children}
      </div>
      <MobileNav />
    </div>
  );
}
