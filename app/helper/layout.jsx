"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { MobileNav } from "@/components/layout/MobileNav";
import { Fab } from "@/components/layout/Fab";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import { useAuth } from "@/context/AuthContext";

export default function HelperLayout({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isOnboarding = pathname?.includes("/onboarding");

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace("/");
      } else if (!user.hasOnboarded && !isOnboarding) {
        router.replace("/helper/onboarding");
      }
    }
  }, [user, loading, isOnboarding, router]);

  if (loading) return <LoadingScreen />;
  if (!user) return <LoadingScreen message="Checking session…" />;

  // On the onboarding page, render just the children (no shell)
  if (isOnboarding) {
    return <>{children}</>;
  }

  return (
    <div
      className="min-h-screen flex flex-col bg-civicbg text-civictext transition-colors duration-300"
    >
      {/* Scrollable page content */}
      <main className="flex-1 overflow-y-auto mobile-scroll helper-content">
        {children}
      </main>

      {/* Fixed bottom nav */}
      <MobileNav />

      {/* FAB — not shown on submit or map pages */}
      {!pathname?.includes("/submit") && !pathname?.includes("/map") && (
        <Fab />
      )}
    </div>
  );
}
