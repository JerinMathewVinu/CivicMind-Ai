"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [supabase] = useState(() => createClient());
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");

    // Safety fallback: force loading to false after 2.5 seconds max
    const safetyTimeout = setTimeout(() => {
      setLoading(false);
    }, 2500);

    if (isDemo) {
      const fetchDemoUser = async () => {
        try {
          const res = await fetch("/api/me?t=" + Date.now(), { cache: "no-store" });
          if (res.ok) {
            const data = await res.json();
            setUser({
              id: "dummy-helper-uid",
              email: "citizen@example.com",
              ...data
            });
            setRole(data.role);
          } else {
            setUser(null);
            setRole(null);
          }
        } catch {
          setUser(null);
          setRole(null);
        } finally {
          setLoading(false);
          clearTimeout(safetyTimeout);
        }
      };
      fetchDemoUser();
      return;
    }

    const fetchRole = async (supaUser) => {
      if (!supaUser) {
        setUser(null);
        setRole(null);
        setLoading(false);
        clearTimeout(safetyTimeout);
        return;
      }

      setUser(supaUser);

      try {
        const res = await fetch("/api/me?t=" + Date.now(), { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setRole(data.role);
          // Merge profile data into user object for convenience
          setUser((prev) => ({ ...prev, ...data }));
        } else {
          setRole("helper");
        }
      } catch {
        setRole("helper");
      } finally {
        setLoading(false);
        clearTimeout(safetyTimeout);
      }
    };

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      fetchRole(session?.user ?? null);
    }).catch(() => {
      setLoading(false);
      clearTimeout(safetyTimeout);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setLoading(true);
      fetchRole(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
      clearTimeout(safetyTimeout);
    };
  }, [supabase]);

  const signOut = async () => {
    const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");
    if (isDemo) {
      await fetch("/api/auth/demo-logout", { method: "POST" });
      setUser(null);
      setRole(null);
      window.location.href = "/";
      return;
    }
    await supabase.auth.signOut();
    setUser(null);
    setRole(null);
    window.location.href = "/";
  };

  const value = {
    user,
    role,
    loading,
    isAuthenticated: !!user,
    supabase,
    signOut,
    // Convenience — used by helper/layout.jsx for the onboarding gate
    hasOnboarded: user?.hasOnboarded ?? true,  // default true for non-helper roles
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
