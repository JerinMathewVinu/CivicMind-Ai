"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search, Filter, Loader2, Camera, Mic, MapPin, AlertCircle, CheckCircle2,
  ChevronRight, ChevronLeft, User, Calendar, TrendingUp, Trophy, Users, Bell,
  Command, Plus, Trash2, Settings, LogOut, X, Shield, Info, Sparkles, Clock,
  ArrowRight, Check, AlertTriangle, Play, Pause, RefreshCw, Archive, DollarSign,
  Briefcase, Award, ArrowUpRight, Eye, Sparkle, Sun, Moon
} from "lucide-react";
import { capitalize, timeAgo } from "@/lib/utils";


/* ═══════════════════════════════════════════════════════════════════════════
   1. LAYOUT COMPONENTS
   ═══════════════════════════════════════════════════════════════════════════ */

export function AppLayout({ children }) {
  return (
    <div className="min-h-screen bg-civicbg text-civictext font-sans selection:bg-[#3b82f6]/30 selection:text-civictext transition-colors duration-300">
      {children}
    </div>
  );
}

export function DashboardLayout({ children, sidebar, navbar }) {
  return (
    <AppLayout>
      <div className="flex h-screen overflow-hidden">
        {sidebar}
        <div className="flex flex-1 flex-col overflow-hidden">
          {navbar}
          <main className="flex-1 overflow-y-auto px-6 py-8 md:px-8">
            <div className="mx-auto max-w-7xl">
              {children}
            </div>
          </main>
        </div>
      </div>
    </AppLayout>
  );
}

export function PageHeader({ title, subtitle, breadcrumbs, actions }) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center border-b border-white/5 pb-6">
      <div>
        {breadcrumbs && (
          <div className="mb-2 flex items-center gap-1.5 text-xs text-gray-500">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb}>
                <span>{crumb}</span>
                {idx < breadcrumbs.length - 1 && <ChevronRight className="h-3 w-3" />}
              </React.Fragment>
            ))}
          </div>
        )}
        <h1 className="text-3xl font-extrabold tracking-tight text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-gray-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   2. CARDS & PANELS (Glassmorphism & Gradients)
   ═══════════════════════════════════════════════════════════════════════════ */

export function GlassCard({ children, className = "", onClick }) {
  return (
    <motion.div
      onClick={onClick}
      className={`glass-card p-6 ${onClick ? "cursor-pointer" : ""} ${className}`}
      whileHover={onClick ? { scale: 1.015, y: -2 } : {}}
      whileTap={onClick ? { scale: 0.985 } : {}}
    >
      {children}
    </motion.div>
  );
}

export function GlassPanel({ children, className = "", glowColor = "rgba(59,130,246,0.05)" }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-civicborder bg-civicsurface/80 p-6 backdrop-blur-xl ${className} transition-colors duration-300`}
      style={{ boxShadow: `0 4px 30px rgba(0, 0, 0, 0.15), inset 0 0 20px ${glowColor}` }}
    >
      {children}
    </div>
  );
}

export function HeroSection({ children, badgeText, title, description, gradient = "from-[#00D4FF] via-[#6C63FF] to-[#FF3CAC]" }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-civicborder bg-civicsurface p-12 text-center shadow-2xl transition-colors duration-300">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent" />
      <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-blue-500/10 blur-[80px]" />
      <div className="absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-violet-500/10 blur-[80px]" />
      
      {badgeText && (
        <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-blue-500/25 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold text-blue-400">
          <Sparkle className="h-3.5 w-3.5" />
          {badgeText}
        </div>
      )}
      
      <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl">
        <span className={`bg-gradient-to-r ${gradient} bg-clip-text text-transparent`}>
          {title}
        </span>
      </h1>
      
      {description && (
        <p className="mx-auto mt-6 max-w-2xl text-lg text-gray-400 sm:text-xl">
          {description}
        </p>
      )}
      
      {children && <div className="mt-10">{children}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, colorClass = "text-blue-500", bgClass = "bg-blue-500/10" }) {
  return (
    <GlassCard>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</p>
          <h4 className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</h4>
        </div>
        <div className={`rounded-xl p-3 ${bgClass}`}>
          <Icon className={`h-5 w-5 ${colorClass}`} />
        </div>
      </div>
    </GlassCard>
  );
}

export function MetricCard({ title, value, trend, trendDirection = "up", description }) {
  return (
    <GlassCard>
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-4xl font-bold tracking-tight text-white">{value}</span>
        {trend && (
          <span className={`flex items-center gap-0.5 text-xs font-semibold ${
            trendDirection === "up" ? "text-green-400" : "text-red-400"
          }`}>
            {trendDirection === "up" ? "↑" : "↓"} {trend}
          </span>
        )}
      </div>
      {description && <p className="mt-2 text-xs text-gray-500">{description}</p>}
    </GlassCard>
  );
}

export function AnalyticsCard({ title, subtitle, value, children }) {
  return (
    <GlassCard className="flex flex-col gap-4">
      <div>
        <h3 className="text-lg font-bold text-white leading-tight">{title}</h3>
        {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {value && <div className="text-3xl font-black text-white">{value}</div>}
      <div className="flex-1">{children}</div>
    </GlassCard>
  );
}

export function ChartCard({ title, subtitle, children }) {
  return (
    <GlassCard className="flex flex-col">
      <div className="mb-6">
        <h3 className="text-base font-semibold text-white leading-none">{title}</h3>
        {subtitle && <p className="mt-1 text-xs text-gray-500">{subtitle}</p>}
      </div>
      <div className="flex-1 min-h-[220px]">{children}</div>
    </GlassCard>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   3. FEED CARDS (Issue, Notification, Activity, Officer, User)
   ═══════════════════════════════════════════════════════════════════════════ */

export function NotificationCard({ title, message, time, type, isRead, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`flex items-start gap-4 p-4 rounded-xl border transition-all ${
        onClick ? "cursor-pointer" : ""
      } ${
        isRead ? "border-white/5 bg-transparent" : "border-blue-500/20 bg-blue-500/5 shadow-lg shadow-blue-500/5"
      }`}
    >
      <div className={`mt-0.5 rounded-lg p-2 ${
        type === "alert" ? "bg-red-500/10 text-red-400" :
        type === "task_completed" ? "bg-green-500/10 text-green-400" :
        "bg-blue-500/10 text-blue-400"
      }`}>
        {type === "alert" ? <AlertTriangle className="h-4 w-4" /> :
         type === "task_completed" ? <CheckCircle2 className="h-4 w-4" /> :
         <Bell className="h-4 w-4" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold text-sm text-white truncate">{title}</p>
          <span className="text-[10px] text-gray-500 shrink-0">{time}</span>
        </div>
        <p className="text-xs text-gray-400 mt-1 leading-relaxed">{message}</p>
      </div>
      {!isRead && (
        <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0 self-center" />
      )}
    </div>
  );
}

export function ComplaintCard({ report, onClick }) {
  return (
    <GlassCard onClick={onClick} className="flex gap-4">
      {report.image_url ? (
        <img src={report.image_url} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover border border-white/5" />
      ) : (
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-white/5 border border-white/5">
          <Camera className="h-6 w-6 text-gray-600" />
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-semibold text-sm text-white truncate leading-tight">{report.title}</h4>
            <StatusBadge status={report.status} />
          </div>
          {report.description && (
            <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">{report.description}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 mt-3 text-[10px]">
          <CategoryBadge category={report.category} />
          {report.priority && <PriorityBadge priority={report.priority} />}
        </div>
      </div>
    </GlassCard>
  );
}

export const IssueCard = ComplaintCard; // Alias

export function OfficerCard({ worker, onClick, onDelete }) {
  return (
    <GlassCard onClick={onClick} className="flex flex-col gap-4 relative group">
      {onDelete && (
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(worker.id); }}
          className="absolute top-3 right-3 p-1.5 rounded-lg border border-red-500/20 bg-red-500/5 text-red-400 opacity-0 group-hover:opacity-100 hover:bg-red-500/10 transition-opacity cursor-pointer z-10"
          title="Delete Worker"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
      <div className="flex items-start justify-between pr-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 font-bold text-blue-400 border border-blue-500/25">
            {(worker.profile?.full_name || "W").charAt(0).toUpperCase()}
          </div>
          <div>
            <h5 className="font-semibold text-white leading-tight">{worker.profile?.full_name || "Unknown"}</h5>
            <p className="text-xs text-gray-500 mt-0.5 truncate max-w-[150px]">{worker.profile?.email}</p>
          </div>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase shrink-0 ${
          worker.is_available ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-white/5 text-gray-500 border border-white/5"
        }`}>
          {worker.is_available ? "Available" : "Busy"}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-white/5 pt-4 text-xs">
        <div>
          <span className="text-gray-500 block font-bold uppercase text-[9px] tracking-wider">Type / Dept</span>
          <span className="font-semibold text-blue-400 block mt-0.5 capitalize">
            {worker.type || "General Repairs"}
          </span>
        </div>
        <div>
          <span className="text-gray-500 block font-bold uppercase text-[9px] tracking-wider">Zone Assignment</span>
          <span className="font-medium text-gray-300 flex items-center gap-1 mt-0.5">
            <MapPin className="h-3 w-3 text-gray-500" />
            {worker.zone || "Unassigned"}
          </span>
        </div>
        <div>
          <span className="text-gray-500 block font-bold uppercase text-[9px] tracking-wider">Active Tasks</span>
          <span className="font-semibold text-white block mt-0.5">{worker.active_task_count}</span>
        </div>
        <div>
          <span className="text-gray-500 block font-bold uppercase text-[9px] tracking-wider">Completed Jobs</span>
          <span className="font-semibold text-white block mt-0.5">{worker.total_completed}</span>
        </div>
        {worker.profile?.phone && (
          <div className="col-span-2 border-t border-white/5 pt-2 mt-1">
            <span className="text-gray-500 block">Contact: <span className="font-medium text-gray-300 ml-1">{worker.profile.phone}</span></span>
          </div>
        )}
      </div>
    </GlassCard>
  );
}

export function UserCard({ profile }) {
  return (
    <GlassCard className="flex items-center gap-4">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 font-extrabold text-blue-400 border border-blue-500/20">
        {(profile.fullName || "U").charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <h5 className="font-bold text-white leading-tight">{profile.fullName}</h5>
        <p className="text-xs text-gray-500 mt-0.5">{profile.email}</p>
        <span className="inline-block mt-2 rounded-full bg-blue-500/10 border border-blue-500/25 px-2 py-0.5 text-[10px] font-medium text-blue-400 capitalize">
          {profile.role}
        </span>
      </div>
    </GlassCard>
  );
}

export function MapMarkerCard({ report, onDirectionsClick }) {
  return (
    <div className="p-2 space-y-2 max-w-sm">
      <p className="font-semibold text-sm text-white">{report.title}</p>
      {report.description && (
        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">{report.description}</p>
      )}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/5">
        <CategoryBadge category={report.category} />
        <StatusBadge status={report.status} />
        {onDirectionsClick && (
          <button
            onClick={onDirectionsClick}
            className="flex items-center gap-1 text-[10px] font-semibold text-blue-400 hover:text-blue-300 hover:underline ml-auto"
          >
            <ArrowUpRight className="h-3 w-3" />
            Navigate
          </button>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   4. BADGES
   ═══════════════════════════════════════════════════════════════════════════ */

export function SeverityBadge({ severity }) {
  const c = severity === "critical" ? "bg-red-500/10 text-red-400 border-red-500/20" :
            severity === "high" ? "bg-orange-500/10 text-orange-400 border-orange-500/20" :
            severity === "medium" ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" :
            "bg-green-500/10 text-green-400 border-green-500/20";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${c}`}>
      {severity}
    </span>
  );
}

export const PriorityBadge = SeverityBadge; // Alias

export function StatusBadge({ status }) {
  const c = status === "resolved" ? "bg-green-500/10 text-green-400 border-green-500/20" :
            status === "in_progress" ? "bg-sky-500/10 text-sky-400 border-sky-500/20" :
            status === "assigned" ? "bg-blue-500/10 text-blue-400 border-blue-500/20" :
            status === "analyzing" ? "bg-purple-500/10 text-purple-400 border-purple-500/20" :
            status === "pending" ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" :
            status === "escalated" ? "bg-red-500/10 text-red-400 border-red-500/20" :
            "bg-white/5 text-gray-400 border-white/10";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${c}`}>
      {status?.replace("_", " ")}
    </span>
  );
}

export function CategoryBadge({ category }) {
  return (
    <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-gray-300 capitalize">
      {category}
    </span>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   5. CONTROLS (Buttons, Inputs, SearchBar, Filters, Tables)
   ═══════════════════════════════════════════════════════════════════════════ */

export function SearchBar({ value, onChange, placeholder = "Search reports..." }) {
  return (
    <div className="relative w-full max-w-md">
      <Search className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-gray-500" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-2xl border border-white/10 bg-white/5 py-3 pl-11 pr-4 text-sm text-white placeholder-gray-500 outline-none transition focus:border-blue-500/40 focus:ring-2 focus:ring-blue-500/10"
      />
    </div>
  );
}

export function FilterPanel({ filters, onClear }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 shadow-md">
        <Filter className="h-4 w-4 text-gray-400" />
        <span className="text-xs text-gray-500 font-medium">Filters:</span>
        {filters}
      </div>
      {onClear && (
        <button
          onClick={onClear}
          className="text-xs text-blue-400 hover:text-blue-300 hover:underline cursor-pointer"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}

export function ActionToolbar({ left, right }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3">{left}</div>
      <div className="flex flex-wrap items-center gap-3">{right}</div>
    </div>
  );
}

export function DataTable({ headers, rows, emptyMessage = "No data found" }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#0d0d0d] shadow-2xl">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-300">
          <tbody className="divide-y divide-white/5">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={headers.length} className="px-6 py-12 text-center text-gray-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-white/[0.02] transition-colors">
                  {row.map((cell, cellIdx) => (
                    <td key={cellIdx} className="px-6 py-4 align-middle">{cell}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Pagination({ current, total, onPageChange }) {
  if (total <= 1) return null;
  return (
    <div className="flex items-center justify-between border-t border-white/5 pt-4">
      <button
        disabled={current === 1}
        onClick={() => onPageChange(current - 1)}
        className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-gray-300 transition hover:bg-white/10 disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" /> Previous
      </button>
      <span className="text-xs text-gray-500">
        Page <span className="text-white font-medium">{current}</span> of {total}
      </span>
      <button
        disabled={current === total}
        onClick={() => onPageChange(current + 1)}
        className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-gray-300 transition hover:bg-white/10 disabled:opacity-40"
      >
        Next <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   6. NAVIGATION SHELLS
   ═══════════════════════════════════════════════════════════════════════════ */

export function Sidebar({ open, onClose, links, portal, user }) {
  return (
    <>
      {/* Mobile backdrop */}
      <AnimatePresence>
        {open && (
          <motion.div
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>

      <div className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-white/5 bg-[#0d0d0d] transition-transform duration-300 lg:static lg:translate-x-0 ${
        open ? "translate-x-0" : "-translate-x-full"
      }`}>
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/5 px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-sm font-black text-white">
              CM
            </div>
            <span className="font-extrabold text-white tracking-wide text-md">CivicMind</span>
          </div>
          {onClose && (
            <button onClick={onClose} className="rounded-lg p-1 text-gray-400 hover:bg-white/5 lg:hidden">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav className="flex-1 space-y-1.5 px-4 py-6 overflow-y-auto">
          {links.map((link) => {
            const Icon = link.icon;
            const active = typeof window !== "undefined" && window.location.pathname.startsWith(link.to);
            return (
              <a
                key={link.to}
                href={link.to}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                  active
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/15"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {link.label}
              </a>
            );
          })}
        </nav>

        {user && (
          <div className="border-t border-white/5 p-4 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-500/10 font-bold text-blue-400 border border-blue-500/25">
              {user.fullName?.charAt(0).toUpperCase() || "?"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user.fullName}</p>
              <p className="truncate text-[10px] text-gray-500 capitalize">{portal} Circle</p>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export function Navbar({ onToggleSidebar, portal, user, notifications = [], onSignOut }) {
  const [openDropdown, setOpenDropdown] = useState(false);
  const [openNotifications, setOpenNotifications] = useState(false);
  const [localNotifications, setLocalNotifications] = useState(notifications);

  useEffect(() => {
    setLocalNotifications(notifications);
  }, [notifications]);

  const unreadCount = localNotifications.filter((n) => !n.is_read).length;

  const handleMarkRead = async (id) => {
    try {
      await fetch(`/api/notifications?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_read: true }),
      });
      setLocalNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    if (!user?.id) return;
    try {
      await fetch(`/api/notifications?user_id=${user.id}&mark_all=true`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_read: true }),
      });
      setLocalNotifications((prev) =>
        prev.map((n) => ({ ...n, is_read: true }))
      );
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/5 bg-[#0d0d0d]/80 px-6 backdrop-blur-md relative z-30">
      <div className="flex items-center gap-4">
        <button
          onClick={onToggleSidebar}
          className="rounded-xl border border-white/10 bg-white/5 p-2 text-gray-300 transition hover:bg-white/10 lg:hidden cursor-pointer"
        >
          <Plus className="h-5 w-5 rotate-45" />
        </button>
        <div className="hidden items-center gap-2 rounded-xl bg-blue-500/5 px-3 py-1.5 border border-blue-500/10 text-xs font-medium text-blue-400 lg:flex capitalize">
          <Shield className="h-3.5 w-3.5" />
          {portal} console
        </div>
      </div>

      <div className="flex items-center gap-4 relative">
        {/* Alerts count */}
        <div className="relative">
          <button
            onClick={() => {
              setOpenNotifications(!openNotifications);
              setOpenDropdown(false);
            }}
            className="relative rounded-xl border border-white/10 bg-white/5 p-2 text-gray-400 hover:text-white cursor-pointer hover:bg-white/[0.08] transition-colors"
            aria-label="Toggle notifications"
          >
            <Bell className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-black text-white">
                {unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {openNotifications && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setOpenNotifications(false)} />
                <motion.div
                  className="absolute right-0 mt-2.5 w-80 origin-top-right rounded-2xl border border-white/15 bg-[#0d0d0d] p-3.5 shadow-2xl z-50 flex flex-col gap-2.5"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-white/5">
                    <span className="text-xs font-bold text-white">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={handleMarkAllRead}
                        className="text-[10px] font-semibold text-blue-400 hover:underline cursor-pointer animate-fade-in"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  
                  <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                    {localNotifications.length === 0 ? (
                      <div className="py-6 text-center text-[10px] text-gray-500">
                        All caught up! No notifications.
                      </div>
                    ) : (
                      localNotifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => !n.is_read && handleMarkRead(n.id)}
                          className={`p-2.5 rounded-xl border border-white/5 text-left transition-all ${
                            n.is_read
                              ? "bg-white/[0.01] hover:bg-white/[0.03]"
                              : "bg-blue-500/[0.04] border-blue-500/10 hover:bg-blue-500/[0.07] cursor-pointer"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-white leading-tight">
                              {n.title}
                            </span>
                            {!n.is_read && (
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0 mt-1" />
                            )}
                          </div>
                          <p className="text-[10px] text-gray-400 mt-1 leading-relaxed">
                            {n.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        {/* User avatar dropdown */}
        <div className="relative">
          <button
            onClick={() => setOpenDropdown(!openDropdown)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500/10 border border-blue-500/20 font-semibold text-blue-400 hover:opacity-90 cursor-pointer"
          >
            {user?.fullName?.charAt(0).toUpperCase() || "?"}
          </button>

          <AnimatePresence>
            {openDropdown && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setOpenDropdown(false)} />
                <motion.div
                  className="absolute right-0 mt-2.5 w-56 origin-top-right rounded-2xl border border-white/15 bg-[#0d0d0d] p-1.5 shadow-2xl z-50"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <div className="px-3.5 py-2.5 border-b border-white/5">
                    <p className="text-xs font-semibold text-white">{user?.fullName}</p>
                    <p className="text-[10px] text-gray-500 truncate mt-0.5">{user?.email}</p>
                  </div>
                  <button
                    onClick={() => { setOpenDropdown(false); onSignOut?.(); }}
                    className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-left text-xs font-medium text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}

export const UserDropdown = React.Fragment; // Embedded inside Navbar
export const ThemeSwitcher = () => null;

/* ═══════════════════════════════════════════════════════════════════════════
   7. INTERACTIVE WIDGETS (CommandPalette, Timeline, ActivityFeed, QuickActions)
   ═══════════════════════════════════════════════════════════════════════════ */

export function CommandPalette({ open, onClose, items }) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (open) onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const filtered = items.filter((item) =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/70 backdrop-blur-sm">
          <div className="fixed inset-0" onClick={onClose} />
          <motion.div
            className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-[#0d0d0d] shadow-2xl z-50"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="flex items-center gap-3 border-b border-white/5 px-4 py-3">
              <Command className="h-5 w-5 text-gray-500" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search tools and navigation..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-1 bg-transparent text-sm text-white placeholder-gray-500 outline-none"
              />
              <span className="rounded bg-white/5 border border-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-gray-400">ESC</span>
            </div>

            <div className="max-h-72 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="py-6 text-center text-xs text-gray-500">No results found</div>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => { item.action(); onClose(); }}
                      className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold text-gray-300 hover:bg-blue-600 hover:text-white cursor-pointer transition-colors"
                    >
                      {Icon && <Icon className="h-4.5 w-4.5 shrink-0 text-gray-400 group-hover:text-white" />}
                      {item.label}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Timeline({ events }) {
  return (
    <div className="flow-root">
      <ul className="-mb-8">
        {events.map((event, eventIdx) => (
          <li key={event.id || eventIdx}>
            <div className="relative pb-8">
              {eventIdx !== events.length - 1 ? (
                <span className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-white/5" aria-hidden="true" />
              ) : null}
              <div className="relative flex space-x-3">
                <div>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full bg-[#141414] border border-white/5`}>
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                  </span>
                </div>
                <div className="flex-1 min-w-0 pt-1.5 flex justify-between gap-4">
                  <div>
                    <p className="text-xs text-gray-300">{event.content}</p>
                  </div>
                  <div className="whitespace-nowrap text-right text-[10px] text-gray-500">
                    {event.time}
                  </div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ActivityFeed({ activities }) {
  return (
    <div className="space-y-4">
      {activities.map((a, idx) => (
        <div key={idx} className="flex gap-3 text-xs leading-relaxed">
          <span className="h-1.5 w-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <span className="text-white font-medium">{a.title}</span> &middot; <span className="text-gray-400">{a.details}</span>
            <p className="text-[10px] text-gray-500 mt-0.5">{a.time}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function QuickActions({ actions }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {actions.map((act, idx) => {
        const Icon = act.icon;
        return (
          <button
            key={idx}
            onClick={act.onClick}
            className="flex flex-col items-center gap-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-center text-xs font-semibold text-gray-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            {Icon && <Icon className="h-5 w-5 text-gray-400" />}
            {act.label}
          </button>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   8. OVERLAYS & SHEETS (Modal, Drawer, Toast, Dialog)
   ═══════════════════════════════════════════════════════════════════════════ */

export function Modal({ open, onClose, title, children }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="fixed inset-0" onClick={onClose} />
          <motion.div
            className="relative w-full max-w-md rounded-3xl border border-white/15 bg-[#0d0d0d] p-6 shadow-2xl z-50"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white leading-none">{title}</h3>
              <button onClick={onClose} className="rounded-lg p-1 text-gray-400 hover:bg-white/5 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Drawer({ open, onClose, title, children }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
          <div className="fixed inset-0" onClick={onClose} />
          <motion.div
            className="relative h-full w-full max-w-md border-l border-white/10 bg-[#0d0d0d] p-6 shadow-2xl z-50 flex flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 220 }}
          >
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-xl font-black text-white leading-none">{title}</h3>
              <button onClick={onClose} className="rounded-xl border border-white/10 bg-white/5 p-2 text-gray-400 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto pr-1 space-y-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Toast({ message, type = "success", open, onClose }) {
  useEffect(() => {
    if (open && onClose) {
      const timer = setTimeout(onClose, 3000);
      return () => clearTimeout(timer);
    }
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border bg-[#0d0d0d] px-4.5 py-3 shadow-2xl"
          style={type === "success"
            ? { borderColor: "rgba(34,197,94,0.3)", background: "rgba(34,197,94,0.05)" }
            : { borderColor: "rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.05)" }
          }
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
        >
          {type === "success" ? (
            <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
          )}
          <span className="text-sm font-semibold text-white">{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmationDialog({ open, onClose, onConfirm, title, message, confirmText = "Confirm", isDangerous = false }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-gray-400 mt-2 leading-relaxed">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          onClick={onClose}
          className="rounded-xl border border-white/10 bg-white/5 px-4.5 py-2.5 text-xs font-semibold text-gray-300 transition hover:bg-white/10 cursor-pointer"
        >
          Cancel
        </button>
        <button
          onClick={() => { onConfirm(); onClose(); }}
          className={`rounded-xl px-4.5 py-2.5 text-xs font-semibold text-white transition cursor-pointer ${
            isDangerous ? "bg-red-600 hover:bg-red-500" : "bg-blue-600 hover:bg-blue-500"
          }`}
        >
          {confirmText}
        </button>
      </div>
    </Modal>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   9. FEEDBACK STATES
   ═══════════════════════════════════════════════════════════════════════════ */

export function LoadingSkeleton({ className = "h-20" }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/5 bg-white/[0.01] ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/[0.03] to-transparent" />
    </div>
  );
}

export function EmptyState({ title = "No records found", description = "No items to show in this view.", icon: Icon = Archive, actions }) {
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-3xl border border-dashed border-white/10 bg-transparent">
      <div className="rounded-2xl bg-white/[0.02] p-4 border border-white/5 text-gray-500 mb-4">
        <Icon className="h-8 w-8" />
      </div>
      <h4 className="font-bold text-white text-md">{title}</h4>
      <p className="text-xs text-gray-500 mt-1 max-w-xs leading-relaxed">{description}</p>
      {actions && <div className="mt-6">{actions}</div>}
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", message = "Could not fetch resources.", onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center rounded-3xl border border-red-500/10 bg-red-500/[0.01]">
      <div className="rounded-2xl bg-red-500/10 p-3 border border-red-500/20 text-red-400 mb-4">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h4 className="font-bold text-red-400 text-sm">{title}</h4>
      <p className="text-xs text-gray-500 mt-1 max-w-xs leading-relaxed">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-white/5 border border-white/10 px-4 py-2 text-xs font-semibold text-gray-300 hover:bg-white/10 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Connection
        </button>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   10. UPLOADERS & LOCATORS
   ═══════════════════════════════════════════════════════════════════════════ */

export function ImageUploader({ value, onChange }) {
  const [preview, setPreview] = useState(value);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreview(url);
      onChange?.({ blob: file, url });
    }
  };

  return (
    <div className="space-y-4">
      {preview ? (
        <div className="relative rounded-2xl overflow-hidden border border-white/10 group">
          <img src={preview} alt="Captured preview" className="w-full h-48 object-cover" />
          <button
            onClick={() => { setPreview(null); onChange?.(null); }}
            className="absolute top-2.5 right-2.5 rounded-full bg-black/60 p-1.5 text-white hover:bg-black/80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-white/10 bg-white/[0.01] p-8 transition-colors hover:border-blue-500/40 hover:bg-blue-500/[0.02]">
          <Camera className="h-8 w-8 text-gray-500" />
          <div className="text-center">
            <span className="text-xs font-semibold text-gray-300">Tap to snap a photo</span>
            <p className="text-[10px] text-gray-500 mt-1">Camera or library media file</p>
          </div>
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
        </label>
      )}
    </div>
  );
}

export const FileDropzone = ImageUploader; // Alias

export function LocationPicker({ loading, position, error, onTrigger }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.01] p-5 space-y-4">
      <div className="flex items-center gap-3">
        <div className={`rounded-xl p-2.5 ${position ? "bg-green-500/10 text-green-400" : "bg-blue-500/10 text-blue-400"}`}>
          <MapPin className="h-5 w-5" />
        </div>
        <div>
          <h5 className="font-semibold text-sm text-white">Geotagging Matrix</h5>
          <p className="text-[10px] text-gray-500 mt-0.5">Auto-tagging report coordinates</p>
        </div>
        {!position && onTrigger && (
          <button
            disabled={loading}
            type="button"
            onClick={onTrigger}
            className="ml-auto inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5" />}
            Get GPS
          </button>
        )}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-xs text-gray-500 animate-pulse">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-500" /> Fetching satellite locks...
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-xs text-red-400">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </div>
      )}

      {position && (
        <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-4 text-xs">
          <div>
            <span className="text-gray-500">Latitude</span>
            <span className="font-mono text-gray-300 block mt-0.5">{position.lat.toFixed(6)}</span>
          </div>
          <div>
            <span className="text-gray-500">Longitude</span>
            <span className="font-mono text-gray-300 block mt-0.5">{position.lng.toFixed(6)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export const MapSelector = LocationPicker; // Alias

/* ═══════════════════════════════════════════════════════════════════════════
   11. AI DIAGNOSTICS & TELEMETRY
   ═══════════════════════════════════════════════════════════════════════════ */

export function ConfidenceMeter({ value }) {
  const percent = Math.round(value * 100);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10px] text-gray-500 font-mono">
        <span>Confidence Index</span>
        <span>{percent}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function SeverityMeter({ value }) {
  const percent = Math.round(value * 100);
  const color = value >= 0.8 ? "from-red-500 to-rose-600" :
                value >= 0.6 ? "from-orange-500 to-amber-600" :
                value >= 0.35 ? "from-yellow-400 to-orange-500" :
                "from-green-500 to-emerald-600";
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10px] text-gray-500 font-mono">
        <span>Severity Priority Score</span>
        <span>{percent}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-500`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function ProgressStepper({ current, steps }) {
  return (
    <div className="flex items-center justify-between">
      {steps.map((st, idx) => (
        <React.Fragment key={idx}>
          <div className="flex flex-col items-center gap-1.5">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold border transition-all ${
                idx <= current
                  ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/20"
                  : "bg-[#0d0d0d] border-white/10 text-gray-500"
              }`}
            >
              {idx < current ? "✓" : idx + 1}
            </div>
            <span className="text-[10px] text-gray-500">{st}</span>
          </div>
          {idx < steps.length - 1 && (
            <div className={`h-0.5 flex-1 mx-2 rounded transition-colors ${
              idx < current ? "bg-blue-600" : "bg-white/5"
            }`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

export function PredictionCard({ title, category, priority, confidence, summary, suggestedAction }) {
  return (
    <GlassCard className="border border-purple-500/10 bg-purple-500/[0.01]">
      <div className="mb-4 flex items-center gap-2">
        <Sparkles className="h-4.5 w-4.5 text-purple-400" />
        <span className="text-xs font-bold text-purple-400 uppercase tracking-widest">Inference Matrix</span>
      </div>
      <h4 className="text-lg font-bold text-white tracking-tight">{title}</h4>
      <p className="text-xs text-gray-400 mt-2 leading-relaxed">{summary}</p>
      
      <div className="mt-4 grid grid-cols-2 gap-4 border-t border-white/5 pt-4 text-xs">
        <div>
          <span className="text-gray-500 block">Classified Category</span>
          <span className="font-semibold text-gray-200 mt-0.5 block capitalize">{category}</span>
        </div>
        <div>
          <span className="text-gray-500 block">Prediction Urgency</span>
          <span className="font-semibold text-gray-200 mt-0.5 block capitalize">{priority}</span>
        </div>
      </div>
      
      {confidence > 0 && (
        <div className="mt-4">
          <ConfidenceMeter value={confidence} />
        </div>
      )}
      
      {suggestedAction && (
        <div className="mt-4 border-t border-white/5 pt-4">
          <span className="text-xs text-purple-400/80 font-bold block mb-1">Recommended Direct Action</span>
          <p className="text-xs text-gray-400 leading-relaxed italic">"{suggestedAction}"</p>
        </div>
      )}
    </GlassCard>
  );
}

export function YOLOResultCard({ detections = [], inferenceTime = 24 }) {
  return (
    <GlassPanel glowColor="rgba(168,85,247,0.05)">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Eye className="h-4.5 w-4.5 text-purple-400" />
          <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">YOLOv8 Vision Scanner</span>
        </div>
        <span className="font-mono text-[10px] text-gray-500">Inference: {inferenceTime}ms</span>
      </div>

      {detections.length === 0 ? (
        <p className="text-xs text-gray-500 py-2">No infrastructure targets identified in standard bounding margins.</p>
      ) : (
        <div className="space-y-3">
          {detections.map((d, idx) => (
            <div key={idx} className="flex items-center justify-between rounded-xl bg-white/[0.02] border border-white/5 px-3 py-2 text-xs">
              <span className="font-semibold text-gray-300 capitalize">{d.label?.replace("_", " ")}</span>
              <span className="font-mono text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-md text-[10px] border border-purple-500/20">
                {(d.confidence * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </GlassPanel>
  );
}

export function NLPAnalysisCard({ processedText, sentiment, keywords = [], intent }) {
  return (
    <GlassPanel glowColor="rgba(59,130,246,0.05)">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="h-4.5 w-4.5 text-blue-400" />
        <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">NLP Text Vectorizer</span>
      </div>

      <div className="space-y-4 text-xs">
        {processedText && (
          <div>
            <span className="text-gray-500 block">Parsed Corpus</span>
            <p className="text-gray-300 mt-1 italic leading-relaxed">"{processedText}"</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-4">
          <div>
            <span className="text-gray-500">Predicted Intent</span>
            <span className="font-semibold text-white block mt-0.5 capitalize">{intent || "Report Category"}</span>
          </div>
          {sentiment && (
            <div>
              <span className="text-gray-500">Urgency Sentiment</span>
              <span className="font-semibold text-white block mt-0.5 capitalize">{sentiment}</span>
            </div>
          )}
        </div>

        {keywords.length > 0 && (
          <div className="border-t border-white/5 pt-4">
            <span className="text-gray-500 block mb-2">Entity Extract Keywords</span>
            <div className="flex flex-wrap gap-1.5">
              {keywords.map((word) => (
                <span key={word} className="rounded-md border border-white/5 bg-white/[0.02] px-2 py-0.5 text-[10px] text-gray-400">
                  {word}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </GlassPanel>
  );
}

export function XGBoostResultCard({ score, probability = 0.85, explanation }) {
  return (
    <GlassPanel glowColor="rgba(249,115,22,0.05)">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="h-4.5 w-4.5 text-orange-400" />
        <span className="text-xs font-bold text-orange-400 uppercase tracking-wider">XGBoost Rank Matrix</span>
      </div>

      <div className="space-y-4">
        <SeverityMeter value={score} />
        
        {explanation && (
          <div className="border-t border-white/5 pt-4 text-xs">
            <span className="text-gray-500 block">Weights Factor Explanation</span>
            <p className="text-gray-400 leading-relaxed mt-1">{explanation}</p>
          </div>
        )}
      </div>
    </GlassPanel>
  );
}
