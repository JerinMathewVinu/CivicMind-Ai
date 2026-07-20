"use client";

import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Trophy, Medal, Star, Users, FileText, CheckCircle2, Loader2, Award } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AppLayout, GlassCard, StatCard } from "@/components/ui/DesignSystem";

const RANK_STYLES = [
  { bg: "rgba(245,158,11,0.05)",  border: "1px solid rgba(245,158,11,0.2)",  badge: "bg-amber-500", text: "text-amber-400", label: "🥇" },
  { bg: "rgba(148,163,184,0.05)",  border: "1px solid rgba(148,163,184,0.2)",  badge: "bg-slate-400", text: "text-slate-300", label: "🥈" },
  { bg: "rgba(249,115,22,0.05)",  border: "1px solid rgba(249,115,22,0.2)",  badge: "bg-orange-600", text: "text-orange-400", label: "🥉" },
];

function Avatar({ name = "?", size = "h-10 w-10" }) {
  const initials = name
    ?.split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?";

  return (
    <div className={`${size} rounded-full flex items-center justify-center font-bold shrink-0`}
      style={{
        background: "linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)",
        border: "1.5px solid rgba(255, 255, 255, 0.08)",
        color: "#60a5fa",
        fontSize: "12px",
      }}
    >
      {initials}
    </div>
  );
}

export default function Leaderboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-civicbg text-civictext transition-colors duration-300">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  const { leaderboard = [], totals = {} } = data || {};
  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);
  const myRank = leaderboard.findIndex((u) => u.id === user?.id || u.fullName.includes("You")) + 1;

  return (
    <div className="min-h-screen px-6 pt-8 pb-24 bg-civicbg text-civictext transition-colors duration-300">
      {/* Header */}
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-500">
          Community Circle
        </p>
        <h1 className="text-3xl font-extrabold mt-1 flex items-center gap-2 text-civictext tracking-tight">
          <Trophy className="w-7 h-7 text-amber-500" />
          Leaderboard
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Top citizen contributors helping resolve local reports.
        </p>
      </div>

      {/* Totals grid */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="glass-card p-3 text-center flex flex-col items-center justify-center border border-civicborder bg-civicsurface transition-colors duration-300">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2 bg-blue-500/10 text-blue-400">
            <Users className="w-4 h-4" />
          </div>
          <p className="text-lg font-bold text-civictext">{totals.contributors ?? 0}</p>
          <p className="text-[10px] text-gray-500">Contributors</p>
        </div>

        <div className="glass-card p-3 text-center flex flex-col items-center justify-center border border-civicborder bg-civicsurface transition-colors duration-300">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2 bg-yellow-500/10 text-yellow-400">
            <FileText className="w-4 h-4" />
          </div>
          <p className="text-lg font-bold text-civictext">{totals.totalReports ?? 0}</p>
          <p className="text-[10px] text-gray-500">Reports</p>
        </div>

        <div className="glass-card p-3 text-center flex flex-col items-center justify-center border border-civicborder bg-civicsurface transition-colors duration-300">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2 bg-green-500/10 text-green-400">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-lg font-bold text-civictext">{totals.resolved ?? 0}</p>
          <p className="text-[10px] text-gray-500">Resolved</p>
        </div>
      </div>

      {/* Personal Rank */}
      {myRank > 0 && (
        <motion.div
          className="flex items-center gap-3 px-4 py-3 rounded-2xl mb-6 text-xs bg-blue-500/5 border border-blue-500/15 text-blue-400"
          initial={{ scale: 0.98 }}
          animate={{ scale: 1 }}
        >
          <Award className="w-5 h-5 shrink-0 text-blue-400" />
          <p>
            You are ranked <span className="font-bold text-civictext">#{myRank}</span> out of {totals.contributors} contributors
          </p>
        </motion.div>
      )}

      {leaderboard.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/10 p-12 text-center flex flex-col items-center">
          <Trophy className="w-10 h-10 text-gray-600 mb-4" />
          <p className="text-xs font-semibold text-gray-400">No active contributors yet</p>
          <p className="text-[10px] text-gray-500 mt-1">Be the first to submit a report!</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top 3 Podium */}
          <div className="space-y-3">
            <h2 className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Top Contributors</h2>
            {top3.map((entry, i) => {
              const style = RANK_STYLES[i] || RANK_STYLES[2];
              const isMe = entry.id === user?.id || entry.fullName.includes("You");

              return (
                <motion.div
                  key={entry.id}
                  className="flex items-center gap-3 p-3.5 rounded-2xl border"
                  style={{
                    background: isMe ? "rgba(59,130,246,0.08)" : style.bg,
                    borderColor: isMe ? "rgba(59,130,246,0.3)" : "var(--civic-border)",
                  }}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <span className="text-2xl w-8 text-center shrink-0">{style.label}</span>
                  <Avatar name={entry.fullName} size="h-10 w-10" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm truncate text-civictext">
                      {entry.fullName}
                    </p>
                    <p className="text-[10px] text-gray-500 mt-0.5">
                      {entry.total} reports &middot; {entry.resolved} resolved
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-sm font-bold ${style.text}`}>{entry.score}</p>
                    <p className="text-[9px] text-gray-500">points</p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Rankings Table list */}
          {rest.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Rankings</h2>
              {rest.map((entry, i) => {
                const rank = i + 4;
                const isMe = entry.id === user?.id || entry.fullName.includes("You");

                return (
                  <motion.div
                    key={entry.id}
                    className="flex items-center gap-3 p-3 rounded-xl border"
                    style={{
                      background: isMe ? "rgba(59,130,246,0.05)" : "var(--civic-card-bg)",
                      borderColor: isMe ? "rgba(59,130,246,0.2)" : "var(--civic-border)",
                    }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                  >
                    <span className="w-6 text-center text-xs font-bold shrink-0 text-gray-500">
                      #{rank}
                    </span>
                    <Avatar name={entry.fullName} size="h-8 w-8" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-civictext truncate">
                        {entry.fullName}
                      </p>
                      <p className="text-[9px] text-gray-500 mt-0.5">
                        {entry.total} reports &middot; {entry.resolved} resolved
                      </p>
                    </div>
                    <span className="text-xs font-mono text-gray-300">
                      {entry.score} pts
                    </span>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Scheme Rules */}
      <div className="rounded-2xl border border-civicborder bg-civicsurface p-4 mt-6 transition-colors duration-300">
        <h3 className="text-[10px] font-bold uppercase tracking-wider mb-3 flex items-center gap-1.5 text-civicmuted">
          <Medal className="w-4 h-4 text-amber-500" />
          Point Accumulation Scheme
        </h3>
        <div className="space-y-2 text-xs leading-none">
          <div className="flex justify-between text-gray-400">
            <span>Submit a verified report</span>
            <span className="font-semibold text-green-400">+10 pts</span>
          </div>
          <div className="flex justify-between text-gray-400">
            <span>Report reaches resolved status</span>
            <span className="font-semibold text-green-400">+20 pts</span>
          </div>
        </div>
      </div>
    </div>
  );
}
