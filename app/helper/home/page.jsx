"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Camera, FileText, Clock, CheckCircle2, Zap, Bell, ChevronRight, TrendingUp, AlertTriangle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useReports, useReportStats } from "@/hooks/useReports";
import { useNotifications } from "@/hooks/useNotifications";
import { AppLayout, GlassCard, StatCard, StatusBadge, PriorityBadge, ThemeSwitcher } from "@/components/ui/DesignSystem";
import { timeAgo } from "@/lib/utils";

export default function HelperHome() {
  const { user } = useAuth();
  const { reports, loading } = useReports({ reporterId: user?.id });
  const { notifications } = useNotifications();
  const stats = useReportStats(reports);

  const firstName = user?.fullName?.split(" ")[0] || user?.email?.split("@")[0] || "there";
  const unread    = notifications?.filter((n) => !n.is_read).length ?? 0;
  const recent    = reports?.slice(0, 5) ?? [];

  return (
    <div className="min-h-screen pb-12 bg-civicbg text-civictext transition-colors duration-300">
      {/* Header Banner */}
      <div className="relative border-b border-civicborder bg-civicsurface px-6 pt-12 pb-8 overflow-hidden transition-colors duration-300">
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-10 blur-3xl pointer-events-none bg-gradient-to-tr from-blue-500 to-indigo-500" />
        
        <div className="flex items-start justify-between relative z-10">
          <div>
            <motion.p
              className="text-xs font-bold uppercase tracking-widest text-blue-500 mb-1.5"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
            >
              Citizen Circle
            </motion.p>
            <motion.h1
              className="text-3xl font-extrabold tracking-tight text-civictext"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
            >
              Hello, {firstName} 👋
            </motion.h1>
            <motion.p
              className="text-xs text-civicmuted mt-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              Monitor local circles and submit new requests.
            </motion.p>
          </div>

          <div className="flex items-center gap-2 relative">
            <ThemeSwitcher />
            
            <Link href="/helper/profile" className="relative">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-civicglass border border-civicborder hover:bg-civicsurface2 transition-colors">
                <Bell className="w-4.5 h-4.5 text-civictext" />
              </div>
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full text-[9px] font-black text-white bg-red-500 flex items-center justify-center px-1">
                  {unread}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Action Button CTA */}
        <motion.div
          className="mt-6"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Link
            href="/helper/submit"
            className="flex items-center justify-between px-5 py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 shadow-xl shadow-blue-600/10 hover:opacity-95 transition-opacity"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                <Camera className="w-5 h-5 text-white" />
              </div>
              <div className="text-left">
                <p className="font-bold text-sm text-white">Report Issue</p>
                <p className="text-[10px] text-white/70 mt-0.5">Submit new civic issue ticket</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/70" />
          </Link>
        </motion.div>
      </div>

      {/* Numerical Stats Grid */}
      <div className="px-6 mt-6 grid grid-cols-2 gap-4">
        <StatCard label="My Reports" value={stats?.total ?? 0} icon={FileText} colorClass="text-blue-400" bgClass="bg-blue-500/10" />
        <StatCard label="Pending" value={stats?.pending ?? 0} icon={Clock} colorClass="text-yellow-400" bgClass="bg-yellow-500/10" />
        <StatCard label="In Progress" value={stats?.inProgress ?? 0} icon={Zap} colorClass="text-purple-400" bgClass="bg-purple-500/10" />
        <StatCard label="Resolved" value={stats?.resolved ?? 0} icon={CheckCircle2} colorClass="text-green-400" bgClass="bg-green-500/10" />
      </div>

      {/* Nature Action / Urban Forestry Contribution Card */}
      <div className="px-6 mt-6 mb-2">
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 flex items-center justify-between shadow-sm overflow-hidden relative transition-colors duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-10 bg-emerald-500 blur-2xl pointer-events-none" />
          
          <div className="flex items-center gap-4 relative z-10">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
              <span className="text-xl">🌳</span>
            </div>
            <div className="text-left">
              <p className="text-[9px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest leading-none mb-1">Nature Score</p>
              <h3 className="text-sm font-bold text-civictext leading-tight">Green City Guardian</h3>
              <p className="text-[10px] text-civicmuted mt-0.5 leading-tight">Resolved environment tickets helped protect 4 trees.</p>
            </div>
          </div>
          <div className="text-right shrink-0 relative z-10">
            <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 rounded-lg px-2.5 py-1 border border-emerald-500/25">
              +140 XP
            </span>
          </div>
        </div>
      </div>

      {/* Recent Feed */}
      <div className="px-6 mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-xs uppercase tracking-wider text-gray-400">
            Recent Submissions
          </h2>
          <Link href="/helper/my-reports" className="text-xs font-semibold text-blue-400 hover:underline">
            See all
          </Link>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card h-24 animate-pulse" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center flex flex-col items-center">
            <TrendingUp className="w-8 h-8 text-gray-600 mb-3" />
            <p className="text-xs font-semibold text-gray-400">No reported issues yet</p>
            <p className="text-[10px] text-gray-500 mt-1">Tap the submission banner above to report a problem.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recent.map((r, i) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <Link href="/helper/my-reports" className="block text-left">
                  <div className="glass-card p-4 flex gap-4 hover:border-white/15">
                    {r.image_url ? (
                      <img src={r.image_url} alt="" className="w-14 h-14 rounded-xl object-cover shrink-0 border border-white/5" />
                    ) : (
                      <div className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0 bg-white/5 border border-white/5">
                        <AlertTriangle className="w-5 h-5 text-gray-500" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <p className="text-sm font-semibold text-civictext truncate leading-tight">{r.title}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <StatusBadge status={r.status} />
                          {r.priority && <PriorityBadge priority={r.priority} />}
                        </div>
                    </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
