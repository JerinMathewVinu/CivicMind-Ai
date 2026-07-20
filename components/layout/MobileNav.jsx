"use client";

import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Home, Map, User, List, Trophy } from "lucide-react";
import { useNotifications } from "@/hooks/useNotifications";

export function MobileNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { notifications } = useNotifications();

  const unreadCount = notifications?.filter((n) => !n.is_read).length ?? 0;

  const items = [
    { href: "/helper/home",       icon: Home,   label: "Home" },
    { href: "/helper/my-reports", icon: List,   label: "Reports" },
    { href: "/helper/map",        icon: Map,    label: "Map" },
    { href: "/helper/leaderboard",icon: Trophy, label: "Leaderboard" },
    { href: "/helper/profile",    icon: User,   label: "Profile" },
  ];

  return (
    <>
      {/* Backdrop blur bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {/* Glass background */}
        <div
          className="mx-auto max-w-lg"
          style={{
            background: "hsla(220, 25%, 10%, 0.85)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
            borderTop: "1px solid hsla(220, 30%, 50%, 0.12)",
            boxShadow: "0 -8px 32px rgba(0,0,0,0.4)",
          }}
        >
          <div className="flex items-center justify-around px-2 py-2 h-[4.5rem]">
            {items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              const isMap = item.href.includes("map");

              return (
                <motion.button
                  key={item.href}
                  id={`nav-${item.href.split("/").pop()}`}
                  onClick={() => router.push(item.href)}
                  className="relative flex flex-col items-center justify-center flex-1 gap-1 py-1 rounded-xl transition-all"
                  whileTap={{ scale: 0.88 }}
                  whileHover={{ scale: 1.05 }}
                >
                  {/* Active indicator pill */}
                  {isActive && (
                    <motion.div
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-xl"
                      style={{ background: "hsla(200, 65%, 48%, 0.15)" }}
                      transition={{ type: "spring", bounce: 0.3, duration: 0.5 }}
                    />
                  )}

                  <div className="relative">
                    <Icon
                      className="w-5 h-5 transition-colors"
                      style={{
                        color: isActive
                          ? "hsl(200, 65%, 62%)"
                          : "hsl(220, 15%, 55%)",
                        strokeWidth: isActive ? 2.2 : 1.8,
                      }}
                    />

                    {/* Unread notification badge (profile item) */}
                    {item.href.includes("profile") && unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center px-[3px]">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </div>

                  <span
                    className="text-[10px] font-medium transition-colors leading-none"
                    style={{
                      color: isActive
                        ? "hsl(200, 65%, 62%)"
                        : "hsl(220, 15%, 50%)",
                    }}
                  >
                    {item.label}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Spacer so content doesn't hide behind nav */}
      <div className="h-[4.5rem]" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }} />
    </>
  );
}
