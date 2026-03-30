"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from "react";
import type { Session, User } from "@supabase/supabase-js";

import { fetchUserProfile } from "@/lib/data";
import { getSupabaseBrowserClient, hasSupabaseEnv } from "@/lib/supabase/client";
import type { UserProfile } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  supabaseReady: boolean;
  loadingSession: boolean;
  loadingProfile: boolean;
  configError: string | null;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function SupabaseAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  const supabaseReady = hasSupabaseEnv();

  async function loadProfile(userId: string | null) {
    if (!supabaseReady || !userId) {
      setProfile(null);
      setLoadingProfile(false);
      return;
    }

    setLoadingProfile(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const nextProfile = await fetchUserProfile(supabase, userId);
      setProfile(nextProfile);
    } catch (error) {
      setConfigError(
        error instanceof Error ? error.message : "读取用户资料失败。"
      );
    } finally {
      setLoadingProfile(false);
    }
  }

  useEffect(() => {
    if (!supabaseReady) {
      setConfigError("请先在 .env.local 中配置 Supabase 连接信息。");
      setLoadingSession(false);
      return;
    }

    const supabase = getSupabaseBrowserClient();

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) {
          throw error;
        }

        setSession(data.session);
        setLoadingSession(false);
        void loadProfile(data.session?.user.id ?? null);
      })
      .catch((error: Error) => {
        setConfigError(error.message);
        setLoadingSession(false);
      });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoadingSession(false);
      void loadProfile(nextSession?.user.id ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabaseReady]);

  async function refreshProfile() {
    await loadProfile(session?.user.id ?? null);
  }

  async function signOut() {
    if (!supabaseReady) {
      return;
    }

    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw error;
    }

    setProfile(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        session,
        profile,
        supabaseReady,
        loadingSession,
        loadingProfile,
        configError,
        refreshProfile,
        signOut
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth 必须在 SupabaseAuthProvider 内使用。");
  }

  return context;
}
