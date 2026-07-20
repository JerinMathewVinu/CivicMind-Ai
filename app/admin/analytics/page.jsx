"use client";

import dynamic from "next/dynamic";
import { Loader2, TrendingUp, Clock, Brain, FileText, CheckCircle2, Shield } from "lucide-react";
import { useReports, useReportStats } from "@/hooks/useReports";
import CategoryPie from "@/components/charts/CategoryPie";
import PriorityBar from "@/components/charts/PriorityBar";
import Timeline from "@/components/charts/Timeline";
import DepartmentPerf from "@/components/charts/DepartmentPerf";
import {
  AppLayout, GlassCard, StatCard, ChartCard
} from "@/components/ui/DesignSystem";

const ReportMap = dynamic(() => import("@/components/maps/ReportMap"), { ssr: false });

export default function Analytics() {
  const { reports, loading } = useReports();
  const stats = useReportStats(reports);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  const resolutionRate = stats.total > 0
    ? ((stats.resolved / stats.total) * 100).toFixed(1)
    : 0;

  const resolvedReports = reports.filter(
    (r) => r.status === "resolved" && r.created_at && r.updated_at
  );
  const avgResolutionHrs = resolvedReports.length > 0
    ? (
        resolvedReports.reduce((sum, r) => {
          return sum + (new Date(r.updated_at) - new Date(r.created_at)) / 3600000;
        }, 0) / resolvedReports.length
      ).toFixed(1)
    : "—";

  const aiAnalyzed = reports.filter((r) => r.ai_summary).length;
  const duplicates = reports.filter((r) => r.status === "duplicate").length;

  return (
    <div className="space-y-6 bg-[#050505] text-[#f3f4f6]">
      {/* Page Header */}
      <div className="border-b border-white/5 pb-5">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-500">Admin Console</p>
        <h1 className="mt-1 text-3xl font-extrabold text-white tracking-tight">Analytics</h1>
        <p className="text-xs text-gray-500 mt-1">Resolution metrics, timelines, and machine learning telemetry logs.</p>
      </div>

      {/* Grid of Custom Metrics */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Resolution Rate" value={`${resolutionRate}%`} icon={CheckCircle2} colorClass="text-green-400" bgClass="bg-green-500/10" />
        <StatCard label="Avg Resolution" value={`${avgResolutionHrs}h`} icon={Clock} colorClass="text-blue-400" bgClass="bg-blue-500/10" />
        <StatCard label="AI Analyzed" value={aiAnalyzed} icon={Brain} colorClass="text-purple-400" bgClass="bg-purple-500/10" />
        <StatCard label="Duplicates Filtered" value={duplicates} icon={Shield} colorClass="text-orange-400" bgClass="bg-orange-500/10" />
      </div>

      {/* Recharts Grid */}
      <div className="grid gap-6 md:grid-cols-2">
        <ChartCard title="7-Day Trend" subtitle="Submission count logs over the last 7 days">
          <Timeline data={stats.last7Days} />
        </ChartCard>
        <ChartCard title="By Category" subtitle="Issue type breakdown distribution">
          <CategoryPie byCategory={stats.byCategory} />
        </ChartCard>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <ChartCard title="By Priority" subtitle="Urgency classification counts">
          <PriorityBar byPriority={stats.byPriority} />
        </ChartCard>
        <ChartCard title="Resolution by Category" subtitle="Officer completion rate per category">
          <DepartmentPerf reports={reports} />
        </ChartCard>
      </div>

      {/* Geographic Base Map */}
      <div className="rounded-2xl border border-white/5 bg-[#0d0d0d] p-5 shadow-2xl">
        <h3 className="text-base font-semibold text-white">Live operational sensor distribution map</h3>
        <p className="mt-1 text-xs text-gray-500 mb-4">Pins plotted for all resolved, duplicates, and escalated issues.</p>
        <div className="h-96 rounded-xl overflow-hidden border border-white/5">
          <ReportMap reports={reports} />
        </div>
      </div>
    </div>
  );
}
