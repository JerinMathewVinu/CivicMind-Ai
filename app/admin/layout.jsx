"use client";

import { useState } from "react";
import { LayoutDashboard, FileText, Users, BarChart3, Megaphone, Briefcase } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/hooks/useNotifications";
import { DashboardLayout, Sidebar, Navbar } from "@/components/ui/DesignSystem";

const links = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/reports", label: "Reports", icon: FileText },
  { to: "/admin/workers", label: "Workers", icon: Users },
  { to: "/admin/departments", label: "Departments", icon: Briefcase },
  { to: "/admin/analytics",   label: "Analytics",   icon: BarChart3 },
  { to: "/admin/community",   label: "Community",   icon: Megaphone },
];

export default function AdminLayout({ children }) {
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
          portal="admin"
          user={user}
        />
      }
      navbar={
        <Navbar
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          portal="admin"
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
