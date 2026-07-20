"use client";

import { useState } from "react";
import { Loader2, Brain, UserPlus, ChevronDown, ChevronUp, FileText, SlidersHorizontal, MapPin, Cpu, Activity, Play } from "lucide-react";
import { useReports } from "@/hooks/useReports";
import { timeAgo, capitalize } from "@/lib/utils";
import { CATEGORIES } from "@/lib/constants";
import {
  AppLayout, GlassCard, StatusBadge, PriorityBadge, CategoryBadge,
  ConfidenceMeter, SeverityMeter, YOLOResultCard, NLPAnalysisCard, XGBoostResultCard
} from "@/components/ui/DesignSystem";

export default function Reports() {
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  const { reports, loading, refetch } = useReports({
    status: statusFilter || undefined,
    category: categoryFilter || undefined,
  });

  const handleAnalyze = async (report) => {
    setActionLoading(`analyze-${report.id}`);
    try {
      await fetch("/api/analyze-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: report.id,
          imageUrl: report.image_url,
          description: report.description || report.title
        }),
      });
      refetch();
    } catch { } finally { setActionLoading(null); }
  };

  const handleAutoAssign = async (report) => {
    setActionLoading(`assign-${report.id}`);
    try {
      await fetch("/api/auto-assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: report.id,
          reportLat: report.lat,
          reportLng: report.lng
        }),
      });
      refetch();
    } catch { } finally { setActionLoading(null); }
  };

  return (
    <div className="space-y-6 bg-[#050505] text-[#f3f4f6]">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-blue-500">Admin Console</p>
        <h1 className="mt-1 text-3xl font-extrabold text-white tracking-tight">Reports</h1>
        <p className="text-xs text-gray-500 mt-1">Review, dispatch, and analyze reported municipal incidents.</p>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 shadow-md">
          <SlidersHorizontal className="h-4.5 w-4.5 text-gray-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-transparent text-xs text-gray-300 outline-none cursor-pointer font-semibold"
          >
            <option value="" className="bg-[#0d0d0d] text-gray-400">All Statuses</option>
            {["pending", "analyzing", "assigned", "in_progress", "resolved", "duplicate", "escalated"].map((s) => (
              <option key={s} value={s} className="bg-[#0d0d0d] text-white">{capitalize(s?.replace("_", " "))}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 shadow-md">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-transparent text-xs text-gray-300 outline-none cursor-pointer font-semibold"
          >
            <option value="" className="bg-[#0d0d0d] text-gray-400">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value} className="bg-[#0d0d0d] text-white">{c.label}</option>
            ))}
          </select>
        </div>

        {(statusFilter || categoryFilter) && (
          <button
            onClick={() => { setStatusFilter(""); setCategoryFilter(""); }}
            className="text-xs text-blue-400 hover:text-blue-300 hover:underline cursor-pointer ml-2"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Reports Table / List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/[0.01] border border-white/5" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/10 p-12 text-center flex flex-col items-center">
          <FileText className="mx-auto mb-4 h-10 w-10 text-gray-600" />
          <p className="text-xs font-semibold text-gray-400">No reports match the current filters</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((report) => {
            const isExpanded = expandedId === report.id;
            return (
              <div key={report.id} className="overflow-hidden rounded-2xl border border-white/5 bg-[#0d0d0d] shadow-xl">
                <div
                  className="flex cursor-pointer items-start gap-4 p-4 hover:bg-white/[0.01] transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : report.id)}
                >
                  {report.image_url ? (
                    <img src={report.image_url} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover border border-white/5" />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white/5 border border-white/5">
                      <FileText className="h-6 w-6 text-gray-500" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm text-white truncate leading-tight">{report.title}</h3>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 shrink-0 text-gray-500" />
                      ) : (
                        <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" />
                      )}
                    </div>
                    {report.description && (
                      <p className="mt-1 text-xs text-gray-400 line-clamp-1 leading-relaxed">{report.description}</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px]">
                      <StatusBadge status={report.status} />
                      {report.priority && (
                        <PriorityBadge priority={report.priority} />
                      )}
                      {report.category && (
                        <CategoryBadge category={report.category} />
                      )}
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-white/5 bg-white/[0.01] p-5 space-y-5">
                    {/* Location Telemetry */}
                    <div className="flex flex-wrap gap-4 items-center text-xs text-gray-400 font-mono">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-gray-500" />
                        Lat: {report.lat?.toFixed(6)}, Lng: {report.lng?.toFixed(6)}
                      </span>
                      {report.duplicate_of && (
                        <span className="rounded-lg bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 text-[10px] text-amber-400">
                          Duplicate of {report.duplicate_of.slice(0, 8)}...
                        </span>
                      )}
                    </div>

                    {/* AI telemetry logs */}
                    {report.ai_summary && (
                      <div className="grid gap-4 md:grid-cols-3">
                        <YOLOResultCard
                          detections={report.yolo_detections || [{ label: report.category, confidence: report.ai_confidence || 0.85 }]}
                        />
                        <NLPAnalysisCard
                          processedText={report.description || report.title}
                          sentiment={report.priority === "critical" || report.priority === "high" ? "high urgency" : "moderate"}
                          intent={report.category}
                        />
                        <XGBoostResultCard
                          score={report.severity_score || (report.priority === "critical" ? 0.9 : report.priority === "high" ? 0.7 : 0.4)}
                          explanation={`Computed weight factors rank priority score at ${report.xgb_priority_score || "N/A"}.`}
                        />
                      </div>
                    )}

                    {/* AI Actions Row */}
                    <div className="flex flex-wrap gap-2 pt-3 border-t border-white/5">
                      {!report.ai_summary && report.status !== "duplicate" && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleAnalyze(report); }}
                          disabled={!!actionLoading}
                          className="flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500 disabled:opacity-50 cursor-pointer"
                        >
                          {actionLoading === `analyze-${report.id}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Brain className="h-3.5 w-3.5" />
                          )}
                          Run AI Analysis
                        </button>
                      )}
                      {(report.status === "pending" || report.status === "analyzing") && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleAutoAssign(report); }}
                          disabled={!!actionLoading}
                          className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                        >
                          {actionLoading === `assign-${report.id}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <UserPlus className="h-3.5 w-3.5" />
                          )}
                          Auto-Assign Worker
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
