"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  User, Mail, Phone, LogOut, Bell, BellOff,
  FileText, CheckCircle2, Clock, Zap,
  ChevronRight, Shield, Edit2, X, Check, Loader2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useReports, useReportStats } from "@/hooks/useReports";
import { useNotifications } from "@/hooks/useNotifications";

/* ─── Avatar component ──────────────────────────────────────── */
function Avatar({ name = "?", size = 64 }) {
  const initials = name
    ?.split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?";

  return (
    <div
      className="rounded-full flex items-center justify-center font-bold shrink-0"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.35,
        background: "linear-gradient(135deg, hsl(200,65%,38%) 0%, hsl(220,75%,28%) 100%)",
        border: "2px solid hsla(200,65%,55%,0.3)",
        color: "hsl(200,65%,78%)",
        boxShadow: "0 0 24px hsla(200,65%,48%,0.25)",
      }}
    >
      {initials}
    </div>
  );
}

/* ─── Stat card ─────────────────────────────────────────────── */
function StatCard({ label, value, icon: Icon, color, bg, delay = 0 }) {
  return (
    <motion.div
      className="glass-card p-4 flex flex-col"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
    >
      <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: bg }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <p className="text-2xl font-bold" style={{ color: "hsl(210,20%,92%)", fontFamily: "Outfit,sans-serif" }}>
        {value}
      </p>
      <p className="text-xs mt-0.5" style={{ color: "hsl(220,15%,50%)" }}>{label}</p>
    </motion.div>
  );
}

/* ─── Editable name field ───────────────────────────────────── */
function EditableField({ label, value, onSave, icon: Icon }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(draft);
    setSaving(false);
    setEditing(false);
  };

  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-2xl"
      style={{ background: "hsla(220,25%,12%,0.6)", border: "1px solid hsla(220,30%,50%,0.1)" }}
    >
      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: "hsla(200,65%,48%,0.1)" }}>
        <Icon className="w-4 h-4" style={{ color: "hsl(200,65%,58%)" }} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "hsl(220,15%,45%)" }}>
          {label}
        </p>
        {editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full text-sm bg-transparent outline-none mt-0.5"
            style={{ color: "hsl(210,20%,92%)" }}
            onKeyDown={(e) => { if (e.key === "Enter") handleSave(); if (e.key === "Escape") setEditing(false); }}
          />
        ) : (
          <p className="text-sm truncate" style={{ color: value ? "hsl(210,20%,88%)" : "hsl(220,15%,40%)" }}>
            {value || "Not set"}
          </p>
        )}
      </div>
      {editing ? (
        <div className="flex gap-1.5 shrink-0">
          <button
            onClick={() => setEditing(false)}
            className="w-7 h-7 rounded-full flex items-center justify-center"
            style={{ background: "hsla(220,25%,20%,0.8)" }}
          >
            <X className="w-3.5 h-3.5" style={{ color: "hsl(220,15%,55%)" }} />
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-7 h-7 rounded-full flex items-center justify-center"
            style={{ background: "hsla(142,65%,42%,0.2)", border: "1px solid hsla(142,65%,42%,0.3)" }}
          >
            {saving
              ? <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: "hsl(142,65%,55%)" }} />
              : <Check className="w-3.5 h-3.5" style={{ color: "hsl(142,65%,55%)" }} />
            }
          </button>
        </div>
      ) : (
        <button
          onClick={() => { setDraft(value || ""); setEditing(true); }}
          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
          style={{ background: "hsla(220,25%,18%,0.6)" }}
        >
          <Edit2 className="w-3 h-3" style={{ color: "hsl(220,15%,55%)" }} />
        </button>
      )}
    </div>
  );
}

/* ─── Main page ─────────────────────────────────────────────── */
export default function HelperProfile() {
  const { user, signOut } = useAuth();
  const { reports } = useReports({ reporterId: user?.id });
  const { notifications, unreadCount, markAllRead } = useNotifications(user?.id);
  const stats = useReportStats(reports);
  const [savingName, setSavingName] = useState(false);
  const [savingPhone, setSavingPhone] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);

  const fullName = user?.fullName || user?.email?.split("@")[0] || "Citizen";
  const email = user?.email || "";
  const phone = user?.phone || "";

  const handleSaveName = async (name) => {
    setSavingName(true);
    await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: name }),
    });
    setSavingName(false);
    // Reload to reflect new name in context
    window.location.reload();
  };

  const handleSavePhone = async (ph) => {
    setSavingPhone(true);
    await fetch("/api/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: ph }),
    });
    setSavingPhone(false);
  };

  const score = (stats.total * 10) + (stats.resolved * 20);

  return (
    <div className="min-h-screen px-5 pt-8 pb-28" style={{ background: "hsl(220,25%,8%)" }}>

      {/* ── Header ── */}
      <motion.div
        className="mb-6"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: "hsl(200,65%,55%)" }}>
          CivicMind
        </p>
        <h1 className="text-2xl font-bold mt-1" style={{ fontFamily: "Outfit,sans-serif", color: "hsl(210,20%,92%)" }}>
          My Profile
        </h1>
      </motion.div>

      {/* ── Identity card ── */}
      <motion.div
        className="glass-card p-5 mb-4 relative overflow-hidden"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        {/* Glow blob */}
        <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full opacity-10 blur-2xl pointer-events-none"
          style={{ background: "radial-gradient(circle, hsl(200,65%,55%) 0%, transparent 70%)" }} />

        <div className="flex items-center gap-4 relative">
          <Avatar name={fullName} size={60} />
          <div className="flex-1 min-w-0">
            <p className="text-lg font-bold truncate" style={{ color: "hsl(210,20%,92%)", fontFamily: "Outfit,sans-serif" }}>
              {fullName}
            </p>
            <p className="text-xs truncate mt-0.5" style={{ color: "hsl(220,15%,50%)" }}>{email}</p>
            <div className="mt-2 flex items-center gap-2">
              <span
                className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full"
                style={{ background: "hsla(200,65%,48%,0.15)", color: "hsl(200,65%,68%)", border: "1px solid hsla(200,65%,48%,0.25)" }}
              >
                Citizen Helper
              </span>
              <span
                className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full"
                style={{ background: "hsla(36,95%,48%,0.12)", color: "hsl(36,95%,62%)", border: "1px solid hsla(36,95%,48%,0.2)" }}
              >
                ⭐ {score} pts
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <StatCard label="Total Reports" value={stats.total ?? 0} icon={FileText}
          color="hsl(200,65%,55%)" bg="hsla(200,65%,48%,0.12)" delay={0.1} />
        <StatCard label="Resolved" value={stats.resolved ?? 0} icon={CheckCircle2}
          color="hsl(142,65%,55%)" bg="hsla(142,65%,42%,0.12)" delay={0.15} />
        <StatCard label="Pending" value={stats.pending ?? 0} icon={Clock}
          color="hsl(36,95%,60%)" bg="hsla(36,95%,48%,0.12)" delay={0.2} />
        <StatCard label="In Progress" value={stats.inProgress ?? 0} icon={Zap}
          color="hsl(260,65%,68%)" bg="hsla(260,65%,55%,0.12)" delay={0.25} />
      </div>

      {/* ── Account details ── */}
      <motion.div
        className="mb-4"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "hsl(220,15%,45%)" }}>
          Account Details
        </p>
        <div className="space-y-2">
          <EditableField
            label="Full Name"
            value={fullName}
            icon={User}
            onSave={handleSaveName}
          />
          <div
            className="flex items-center gap-3 px-4 py-3 rounded-2xl"
            style={{ background: "hsla(220,25%,12%,0.6)", border: "1px solid hsla(220,30%,50%,0.1)" }}
          >
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: "hsla(200,65%,48%,0.1)" }}>
              <Mail className="w-4 h-4" style={{ color: "hsl(200,65%,58%)" }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "hsl(220,15%,45%)" }}>Email</p>
              <p className="text-sm truncate" style={{ color: "hsl(210,20%,88%)" }}>{email}</p>
            </div>
            <Shield className="w-3.5 h-3.5 shrink-0" style={{ color: "hsl(220,15%,38%)" }} title="Managed by auth provider" />
          </div>
          <EditableField
            label="Phone"
            value={phone}
            icon={Phone}
            onSave={handleSavePhone}
          />
        </div>
      </motion.div>

      {/* ── Notifications panel ── */}
      <motion.div
        className="mb-4"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
      >
        <button
          onClick={() => setShowNotifs((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all"
          style={{
            background: "hsla(220,25%,12%,0.6)",
            border: "1px solid hsla(220,30%,50%,0.1)",
          }}
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center relative"
              style={{ background: "hsla(200,65%,48%,0.1)" }}>
              <Bell className="w-4 h-4" style={{ color: "hsl(200,65%,58%)" }} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[9px] font-bold text-white flex items-center justify-center"
                  style={{ background: "hsl(0,75%,52%)" }}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </div>
            <div className="text-left">
              <p className="text-sm font-medium" style={{ color: "hsl(210,20%,88%)" }}>Notifications</p>
              <p className="text-[10px]" style={{ color: "hsl(220,15%,45%)" }}>
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
              </p>
            </div>
          </div>
          <ChevronRight
            className="w-4 h-4 transition-transform"
            style={{
              color: "hsl(220,15%,45%)",
              transform: showNotifs ? "rotate(90deg)" : "rotate(0deg)",
            }}
          />
        </button>

        {showNotifs && (
          <motion.div
            className="mt-2 rounded-2xl overflow-hidden"
            style={{ border: "1px solid hsla(220,30%,50%,0.1)", background: "hsla(220,25%,10%,0.8)" }}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
          >
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center py-8 gap-2">
                <BellOff className="w-6 h-6" style={{ color: "hsl(220,15%,35%)" }} />
                <p className="text-xs" style={{ color: "hsl(220,15%,45%)" }}>No notifications yet</p>
              </div>
            ) : (
              <>
                {unreadCount > 0 && (
                  <div className="flex justify-end px-4 pt-3">
                    <button
                      onClick={markAllRead}
                      className="text-[10px] font-semibold"
                      style={{ color: "hsl(200,65%,58%)" }}
                    >
                      Mark all read
                    </button>
                  </div>
                )}
                <div className="divide-y" style={{ borderColor: "hsla(220,30%,50%,0.08)" }}>
                  {notifications.slice(0, 8).map((n) => (
                    <div
                      key={n.id}
                      className="px-4 py-3 flex gap-3 items-start"
                      style={{ background: n.is_read ? "transparent" : "hsla(200,65%,48%,0.05)" }}
                    >
                      <div
                        className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                        style={{ background: n.is_read ? "hsl(220,15%,30%)" : "hsl(200,65%,55%)" }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs leading-relaxed" style={{ color: n.is_read ? "hsl(220,15%,55%)" : "hsl(210,20%,85%)" }}>
                          {n.message}
                        </p>
                        <p className="text-[10px] mt-1" style={{ color: "hsl(220,15%,40%)" }}>
                          {n.created_at ? new Date(n.created_at).toLocaleDateString() : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        )}
      </motion.div>

      {/* ── Sign out ── */}
      <motion.button
        id="btn-sign-out"
        onClick={signOut}
        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-semibold text-sm transition-all"
        style={{
          background: "hsla(0,75%,52%,0.1)",
          border: "1px solid hsla(0,75%,52%,0.2)",
          color: "hsl(0,75%,68%)",
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        whileTap={{ scale: 0.97 }}
      >
        <LogOut className="w-4 h-4" />
        Sign Out
      </motion.button>
    </div>
  );
}
