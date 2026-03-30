"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/components/providers/supabase-auth-provider";

interface UsePageGuardOptions {
  guestOnly?: boolean;
  requireProfile?: boolean;
}

export function usePageGuard(options: UsePageGuardOptions = {}) {
  const router = useRouter();
  const {
    user,
    profile,
    loadingSession,
    loadingProfile,
    configError
  } = useAuth();

  useEffect(() => {
    if (configError || loadingSession) {
      return;
    }

    if (options.guestOnly) {
      if (user && !loadingProfile) {
        router.replace(profile ? "/" : "/onboarding");
      }
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (options.requireProfile && !loadingProfile && !profile) {
      router.replace("/onboarding");
    }
  }, [
    configError,
    loadingProfile,
    loadingSession,
    options.guestOnly,
    options.requireProfile,
    profile,
    router,
    user
  ]);

  return {
    user,
    profile,
    loading:
      loadingSession ||
      (!options.guestOnly && Boolean(user) && loadingProfile) ||
      false,
    configError
  };
}
