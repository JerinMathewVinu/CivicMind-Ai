"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { FileText, ArrowRight, MapPin, Cpu, Calendar, TrendingUp, ChevronDown, ChevronUp } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useReports } from "@/hooks/useReports";
import { timeAgo, capitalize } from "@/lib/utils";
import { AppLayout, GlassCard, StatusBadge, PriorityBadge, CategoryBadge, ConfidenceMeter, SeverityMeter } from "@/components/ui/DesignSystem";

const CATEGORIES_TRANSLATIONS = {
  pothole: "pothole",
  garbage: "garbagePile",
  streetlight: "brokenStreetlight",
  flooding: "flooding",
  vandalism: "vandalism",
  other: "other"
};

export default function MyReports() {
  const { user } = useAuth();
  const { reports, loading } = useReports({ reporterId: user?.id });
  const [expandedId, setExpandedId] = useState(null);

  const toggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <div className="min-h-screen px-6 pt-8 pb-24 bg-civicbg text-civictext transition-colors duration-300">
      {/* Header */}
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-500">
          Citizen Circle
        </p>
        <h1 className="text-3xl font-extrabold mt-1 text-civictext tracking-tight">
          My Reports
        </h1>
        <p className="text-xs text-civicmuted mt-1">
          Monitor status telemetry of reported issues in your circle.
        </p>
      </div>

      {/* List content */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-white/[0.01] border border-white/5" />
          ))}
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/10 p-12 text-center flex flex-col items-center justify-center">
          <FileText className="w-10 h-10 text-gray-600 mb-4" />
          <p className="text-xs font-semibold text-gray-400">
            No issues filed in this circle
          </p>
          <Link
            href="/helper/submit"
            className="mt-4 flex items-center gap-1 text-xs font-semibold text-blue-400 hover:underline"
          >
            Report your first issue <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((r, index) => {
            const isExpanded = expandedId === r.id;
            const categoryKey = CATEGORIES_TRANSLATIONS[r.category] || "other";

            return (
              <motion.div
                key={r.id}
                className="overflow-hidden rounded-2xl border border-civicborder bg-civicsurface shadow-xl transition-colors duration-300"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div
                  className="flex gap-4 p-4 cursor-pointer hover:bg-white/[0.01] transition-colors"
                  onClick={() => toggleExpand(r.id)}
                >
                  {/* Image/Map Pin */}
                  {r.image_url ? (
                    <img src={r.image_url} alt="" className="w-20 h-20 rounded-xl object-cover shrink-0 border border-white/5" />
                  ) : (
                    <div className="w-20 h-20 rounded-xl flex items-center justify-center shrink-0 bg-white/5 border border-white/5">
                      <MapPin className="w-5 h-5 text-gray-500" />
                    </div>
                  )}

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-civictext truncate leading-tight">{r.title}</h3>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <StatusBadge status={r.status} />
                          {isExpanded ? <ChevronUp className="h-4 w-4 text-gray-500" /> : <ChevronDown className="h-4 w-4 text-gray-500" />}
                        </div>
                      </div>

                      {r.description && (
                        <p className="text-xs text-gray-400 mt-1 line-clamp-1 leading-relaxed">{r.description}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-3 text-[10px]">
                      <CategoryBadge category={r.category || "other"} />
                      {r.priority && <PriorityBadge priority={r.priority} />}
                    </div>
                  </div>
                </div>

                {/* Collapsible Diagnostic Telemetry Panel */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-white/5"
                    >
                      {/* GPS Details */}
                      {r.lat && r.lng && (
                        <div className="px-4 py-3 bg-[#111] text-[10px] text-gray-500 flex gap-4 font-mono">
                          <span>Lat: {r.lat.toFixed(6)}</span>
                          <span>Lng: {r.lng.toFixed(6)}</span>
                          {r.duplicate_of && (
                            <span className="text-amber-400 font-bold ml-auto">
                              Duplicate of {r.duplicate_of.slice(0, 8)}
                            </span>
                          )}
                        </div>
                      )}

                      {/* AI diagnostics */}
                      {r.ai_summary ? (
                        <div className="px-4 py-4 space-y-4 border-t border-white/5 bg-purple-500/[0.02]">
                          <div className="flex gap-2.5 items-start">
                            <Cpu className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
                            <div className="text-xs leading-relaxed">
                              <p className="font-bold text-purple-400 uppercase tracking-wider text-[10px]">AI Classifier Telemetry</p>
                              <p className="mt-1 text-gray-300">{r.ai_summary}</p>
                              {r.ai_suggested_action && (
                                <p className="mt-2 text-gray-400">
                                  <span className="font-bold text-purple-400">Direct Action:</span> {r.ai_suggested_action}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Meters */}
                          <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-white/5">
                            {r.ai_confidence && (
                              <ConfidenceMeter value={r.ai_confidence} />
                            )}
                            {r.severity_score && (
                              <SeverityMeter value={r.severity_score} />
                            )}
                          </div>

                          {/* Extra telemetry parameters */}
                          {(r.xgb_priority_score || r.nlp_confidence) && (
                            <div className="flex flex-wrap gap-4 font-mono text-[9px] text-purple-400/80 pt-2 border-t border-white/5">
                              {r.xgb_priority_score && <span>XGBoost Index: {r.xgb_priority_score}</span>}
                              {r.nlp_confidence && <span>NLP Score: {r.nlp_confidence}</span>}
                              {r.duplicate_score && <span>Geo Similarity: {r.duplicate_score}</span>}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="px-4 py-4 text-center text-xs text-gray-500 bg-white/[0.01]">
                          <Loader2 className="h-4 w-4 animate-spin mx-auto text-gray-600 mb-2" />
                          AI classifier runs after satellite locks verify. Check back shortly.
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
