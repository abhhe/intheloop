"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authApi, getStoredToken, profileApi, setStoredToken } from "@/lib/api-client";
import {
  DEMO_PROFILE,
  DEMO_USER,
  isDemoModeEnabled,
  setDemoModeEnabled,
} from "@/lib/demo-fallback";
import type { FullProfile, User } from "@/types/careeros";

interface AuthContextValue {
  user: User | null;
  profile: FullProfile | null;
  loading: boolean;
  demoMode: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (fullName: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<FullProfile | null>;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<FullProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState(false);

  const refreshProfile = useCallback(async () => {
    if (isDemoModeEnabled()) {
      setDemoMode(true);
      setUser(DEMO_USER);
      setProfile(DEMO_PROFILE);
      return DEMO_PROFILE;
    }
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      return null;
    }
    try {
      const fullProfile = await profileApi.getMyProfile();
      setProfile(fullProfile);
      setUser((prev) => ({
        id: fullProfile.id,
        email: fullProfile.email,
        full_name: fullProfile.full_name,
        onboarding_completed: fullProfile.onboarding_completed,
        created_at: prev?.created_at || new Date().toISOString(),
      }));
      return fullProfile;
    } catch {
      setStoredToken(null);
      setUser(null);
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (isDemoModeEnabled() && active) {
        setDemoMode(true);
        setUser(DEMO_USER);
        setProfile(DEMO_PROFILE);
      } else {
        const token = getStoredToken();
        if (token && active) {
          await refreshProfile();
        }
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  const enterDemoMode = useCallback(() => {
    setDemoModeEnabled(true);
    setDemoMode(true);
    setUser(DEMO_USER);
    setProfile(DEMO_PROFILE);
  }, []);

  const exitDemoMode = useCallback(() => {
    setDemoModeEnabled(false);
    setDemoMode(false);
    setStoredToken(null);
    setUser(null);
    setProfile(null);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      setDemoModeEnabled(false);
      setDemoMode(false);
      const res = await authApi.login({ email, password });
      setStoredToken(res.access_token);
      setUser(res.user);
      await refreshProfile();
      return res.user;
    },
    [refreshProfile]
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      setDemoModeEnabled(false);
      setDemoMode(false);
      const res = await authApi.register({ full_name: fullName, email, password });
      setStoredToken(res.access_token);
      setUser(res.user);
      await refreshProfile();
      return res.user;
    },
    [refreshProfile]
  );

  const logout = useCallback(async () => {
    try {
      if (!isDemoModeEnabled() && getStoredToken()) {
        await authApi.logout();
      }
    } catch {
      // Clear local session even if server logout fails
    } finally {
      setDemoModeEnabled(false);
      setDemoMode(false);
      setStoredToken(null);
      setUser(null);
      setProfile(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        demoMode,
        login,
        register,
        logout,
        refreshProfile,
        enterDemoMode,
        exitDemoMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
