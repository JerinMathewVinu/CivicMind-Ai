"use client";

import { useState } from "react";
import { ClipboardList, Map, UserCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/hooks/useNotifications";
import { DashboardLayout, Sidebar, Navbar } from "@/components/ui/DesignSystem";

const links = [
  { to: "/worker/dashboard", label: "My Tasks", icon: ClipboardList },
  { to: "/worker/map", label: "Map View", icon: Map },
  { to: "/worker/profile", label: "Profile", icon: UserCircle },
];

export default function WorkerLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { notifications } = useNotifications(user?.id);

  return (
    <DashboardLayout
      sidebar={
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          links={links}
          portal="worker"
          user={user}
        />
      }
      navbar={
        <Navbar
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          portal="worker"
          user={user}
          notifications={notifications}
          onSignOut={signOut}
        />
      }
    >
      {children}
    </DashboardLayout>
  );
}
