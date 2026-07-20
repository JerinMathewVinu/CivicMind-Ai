"use client";

import dynamic from "next/dynamic";
import {
  FileText, Clock, UserCheck, Loader2,
  CheckCircle2, AlertTriangle, Users, Play, Shield
} from "lucide-react";
import { useReports, useReportStats } from "@/hooks/useReports";
import { useWorkers } from "@/hooks/useWorkers";
import { timeAgo, capitalize } from "@/lib/utils";
import CategoryPie from "@/components/charts/CategoryPie";
import PriorityBar from "@/components/charts/PriorityBar";
import Timeline from "@/components/charts/Timeline";
import DepartmentPerf from "@/components/charts/DepartmentPerf";
import {
  AppLayout, GlassCard, StatCard, ChartCard, StatusBadge
} from "@/components/ui/DesignSystem";

const ReportMap = dynamic(() => import("@/components/maps/ReportMap"), { ssr: false });

export default function Dashboard() {
  const { reports, loading } = useReports();
  const stats = useReportStats(reports);
  const { workers } = useWorkers();

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  const availableWorkers = workers.filter((w) => w.is_available).length;

  return (
    <div className="space-y-6 bg-[#050505] text-[#f3f4f6]">
      {/* Page header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center border-b border-white/5 pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-500">Admin Console</p>
          <h1 className="mt-1 text-3xl font-extrabold text-white tracking-tight">Dashboard</h1>
          <p className="text-xs text-gray-500 mt-1">Platform-wide statistics and sensor monitoring.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-green-500/25 bg-green-500/5 px-3.5 py-2 self-start sm:self-center">
          <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
          <span className="text-xs font-bold text-green-400">
            {availableWorkers} Officer{availableWorkers !== 1 ? "s" : ""} Available
          </span>
        </div>
      </div>

      {/* Metrics Stat Cards Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <StatCard label="Total Reports" value={stats.total} icon={FileText} colorClass="text-gray-400" bgClass="bg-white/5" />
        <StatCard label="Pending" value={stats.pending} icon={Clock} colorClass="text-yellow-400" bgClass="bg-yellow-500/10" />
        <StatCard label="Assigned" value={stats.assigned} icon={UserCheck} colorClass="text-blue-400" bgClass="bg-blue-500/10" />
        <StatCard label="In Progress" value={stats.inProgress} icon={Play} colorClass="text-amber-400" bgClass="bg-amber-500/10" />
        <StatCard label="Resolved" value={stats.resolved} icon={CheckCircle2} colorClass="text-green-400" bgClass="bg-green-500/10" />
      </div>

      {/* Analytics Charts Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        <ChartCard title="By Category" subtitle="Issue type allocation breakdown">
          <CategoryPie byCategory={stats.byCategory} />
        </ChartCard>
        <ChartCard title="By Priority" subtitle="Urgency class distribution">
          <PriorityBar byPriority={stats.byPriority} />
        </ChartCard>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <ChartCard title="Activity Timeline" subtitle="Submission count logs over the last 7 days">
          <Timeline data={stats.last7Days} />
        </ChartCard>
        <ChartCard title="Resolution by Category" subtitle="Completion percentage per issue type">
          <DepartmentPerf reports={reports} />
        </ChartCard>
      </div>

      {/* Map Section */}
      <div className="rounded-2xl border border-white/5 bg-[#0d0d0d] p-5 shadow-2xl">
        <h3 className="text-base font-semibold text-white">Live operational circle map</h3>
        <p className="mt-1 text-xs text-gray-500 mb-4">Geographic pins for all filed reports.</p>
        <div className="h-80 overflow-hidden rounded-xl border border-white/5">
          <ReportMap reports={reports} />
        </div>
      </div>

      {/* Tables/Lists Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* Recent Activity */}
        <div className="rounded-2xl border border-white/5 bg-[#0d0d0d] p-5 shadow-2xl">
          <h3 className="mb-4 text-base font-semibold text-white leading-none">Recent Activity</h3>
          {stats.recent.length === 0 ? (
            <p className="py-8 text-center text-xs text-gray-500">No activity logged yet.</p>
          ) : (
            <div className="space-y-4">
              {stats.recent.map((r) => (
                <div key={r.id} className="flex items-center gap-3">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-xs font-semibold text-white">{r.title}</p>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge status={r.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Worker roster */}
        <div className="rounded-2xl border border-white/5 bg-[#0d0d0d] p-5 shadow-2xl">
          <h3 className="mb-4 text-base font-semibold text-white leading-none">Field Roster</h3>
          {workers.length === 0 ? (
            <p className="py-8 text-center text-xs text-gray-500">No registered officers.</p>
          ) : (
            <div className="space-y-3">
              {workers.slice(0, 5).map((w) => (
                <div key={w.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.01] px-3.5 py-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/10 text-xs font-bold text-blue-400 border border-blue-500/20">
                    {(w.profile?.full_name || "W").charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-xs font-semibold text-white">{w.profile?.full_name || "—"}</p>
                    <p className="text-[10px] text-gray-500 mt-0.5">{w.zone || "Zone unassigned"} &middot; {w.active_task_count} active</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    w.is_available ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-white/5 text-gray-500 border border-white/5"
                  }`}>
                    {w.is_available ? "Free" : "Busy"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
