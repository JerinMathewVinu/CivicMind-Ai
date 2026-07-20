"use client";

import { useState, useEffect } from "react";
import {
  Wrench, ClipboardList, Archive, RefreshCw, AlertTriangle,
  Clock, CalendarCheck, DollarSign, CheckCircle2, Loader2, Play, Pause
} from "lucide-react";
import { formatDate, timeAgo } from "@/lib/utils";
import {
  AppLayout, GlassCard, StatCard, StatusBadge
} from "@/components/ui/DesignSystem";

const FREQ_LABEL = { weekly: "Weekly", monthly: "Monthly", quarterly: "Quarterly", annual: "Annual" };

const TABS = [
  { id: "inspections",    label: "Inspections",    icon: ClipboardList },
  { id: "assethistory",   label: "Asset History",  icon: Archive },
  { id: "recurring",      label: "Recurring Tasks", icon: RefreshCw },
];

function InspectionsTab({ inspections }) {
  return inspections.length === 0 ? (
    <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
      <ClipboardList className="mx-auto mb-2 h-8 w-8 text-gray-600" />
      <p className="text-xs font-semibold text-gray-500">No inspections scheduled</p>
    </div>
  ) : (
    <div className="space-y-4">
      {inspections.map((item) => (
        <div key={item.id} className="rounded-2xl border border-white/5 bg-[#0d0d0d] p-4 shadow-xl hover:border-white/10 transition-colors">
          <div className="flex items-start gap-3">
            <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${
              item.status === "overdue" ? "bg-red-500" :
              item.status === "due_soon" ? "bg-amber-500" :
              item.status === "completed" ? "bg-green-500" : "bg-blue-400"
            }`} />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <p className="font-bold text-sm text-white">{item.title}</p>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  item.status === "overdue" ? "bg-red-500/10 text-red-400 border border-red-500/20" :
                  item.status === "due_soon" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
                  item.status === "completed" ? "bg-green-500/10 text-green-400 border border-green-500/20" :
                  "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                }`}>
                  {item.status?.replace("_", " ")}
                </span>
                <span className="rounded-full px-2 py-0.5 text-[10px] font-medium bg-white/5 text-gray-400 border border-white/10">
                  {FREQ_LABEL[item.frequency] || item.frequency}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-gray-500 mt-2 font-mono">
                {item.zone && <span>Zone: <span className="font-bold text-gray-300">{item.zone}</span></span>}
                {item.inspector && <span>Inspector: <span className="font-bold text-gray-300">{item.inspector}</span></span>}
                {item.last_inspected && <span>Last: {formatDate(item.last_inspected, "MMM d, yyyy")}</span>}
                {item.next_due && <span>Next: {formatDate(item.next_due, "MMM d, yyyy")}</span>}
              </div>
              {item.notes && <p className="mt-2 text-xs text-gray-400 italic">"{item.notes}"</p>}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function AssetHistoryTab({ assetHistory }) {
  const totalSpend = assetHistory.reduce((s, a) => s + (Number(a.cost) || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-2xl border border-white/5 bg-[#0d0d0d] px-5 py-4 shadow-xl">
        <div className="rounded-xl bg-green-500/10 p-2.5 text-green-400 border border-green-500/20">
          <DollarSign className="h-5 w-5" />
        </div>
        <div>
          <p className="text-[10px] uppercase font-bold text-gray-500">Cumulative Repair Spend</p>
          <p className="text-xl font-extrabold text-white mt-0.5">
            ₹{totalSpend.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {assetHistory.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
          <Archive className="mx-auto mb-2 h-8 w-8 text-gray-600" />
          <p className="text-xs font-semibold text-gray-500">No asset history records</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#0d0d0d] shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="border-b border-white/5 bg-white/[0.01] text-xs font-semibold uppercase tracking-wider text-gray-400">
                <tr>
                  {["Asset", "Zone", "Repair Type", "Cost", "Date", "Technician"].map((h) => (
                    <th key={h} className="px-6 py-4">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {assetHistory.map((a) => (
                  <tr key={a.id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="px-6 py-4 font-bold text-white">{a.asset_name}</td>
                    <td className="px-6 py-4 text-gray-400">{a.zone || "—"}</td>
                    <td className="px-6 py-4 text-gray-400">{a.repair_type || "—"}</td>
                    <td className="px-6 py-4 font-mono font-bold text-emerald-400">
                      {a.cost > 0 ? `₹${Number(a.cost).toLocaleString("en-IN")}` : "No cost"}
                    </td>
                    <td className="px-6 py-4 text-gray-500 font-mono">{a.repaired_at ? formatDate(a.repaired_at, "MMM d, yyyy") : "—"}</td>
                    <td className="px-6 py-4 text-gray-400">{a.technician || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function RecurringTasksTab({ recurringTasks }) {
  return recurringTasks.length === 0 ? (
    <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
      <RefreshCw className="mx-auto mb-2 h-8 w-8 text-gray-600" />
      <p className="text-xs font-semibold text-gray-500">No recurring tasks configured</p>
    </div>
  ) : (
    <div className="space-y-4">
      {recurringTasks.map((task) => (
        <div key={task.id} className="rounded-2xl border border-white/5 bg-[#0d0d0d] p-4 shadow-xl hover:border-white/10 transition-colors">
          <div className="flex items-start gap-3">
            <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
              task.status === "active" ? "bg-green-500/10 border-green-500/20 text-green-400" : "bg-white/5 border-white/10 text-gray-500"
            }`}>
              {task.status === "active" ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <p className="font-bold text-sm text-white">{task.title}</p>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  task.status === "active" ? "bg-green-500/10 text-green-400 border border-green-500/20" : "bg-white/5 text-gray-500 border border-white/10"
                }`}>
                  {task.status === "active" ? "Active" : "Paused"}
                </span>
                <span className="rounded-full px-2 py-0.5 text-[10px] font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  {FREQ_LABEL[task.frequency] || task.frequency}
                </span>
              </div>
              {task.description && <p className="text-xs text-gray-400 mt-1 leading-relaxed">{task.description}</p>}
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500 mt-2 font-mono">
                {task.zone && <span>Zone: <span className="text-gray-300 font-bold">{task.zone}</span></span>}
                {task.last_run && <span>Last: {formatDate(task.last_run, "MMM d, yyyy")}</span>}
                {task.next_run && <span>Next: {formatDate(task.next_run, "MMM d, yyyy")}</span>}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MaintenancePage() {
  const [activeTab, setActiveTab] = useState("inspections");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/maintenance")
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  const { summary = {}, inspections = [], assetHistory = [], recurringTasks = [] } = data || {};

  const summaryCards = [
    { label: "Overdue Inspections",  value: summary.overdue ?? 0,          icon: AlertTriangle, colorClass: "text-red-400",     bgClass: "bg-red-500/10" },
    { label: "Due Soon",             value: summary.dueSoon ?? 0,           icon: Clock,         colorClass: "text-amber-400",  bgClass: "bg-amber-500/10" },
    { label: "Monthly Spend",        value: `₹${(summary.monthlySpend ?? 0).toLocaleString("en-IN")}`, icon: DollarSign, colorClass: "text-emerald-400", bgClass: "bg-emerald-500/10" },
    { label: "Active Schedules",     value: summary.activeSchedules ?? 0,   icon: CalendarCheck, colorClass: "text-blue-400", bgClass: "bg-blue-500/10" },
  ];

  return (
    <div className="space-y-6 bg-[#050505] text-[#f3f4f6]">
      {/* Header */}
      <div className="border-b border-white/5 pb-5">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-500">Admin Console</p>
        <h1 className="mt-1 text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
          <Wrench className="h-7 w-7 text-blue-500" /> Maintenance
        </h1>
        <p className="mt-1 text-xs text-gray-500">
          Proactive infrastructure management — inspections, assets, and recurring schedules.
        </p>
      </div>

      {/* Summary grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {summaryCards.map(({ label, value, icon, colorClass, bgClass }) => (
          <StatCard key={label} label={label} value={value} icon={icon} colorClass={colorClass} bgClass={bgClass} />
        ))}
      </div>

      {/* Mini Asset History Summary */}
      <div className="rounded-2xl border border-white/5 bg-[#0d0d0d] p-5 shadow-2xl">
        <h3 className="mb-4 text-sm font-semibold text-white flex items-center gap-2 leading-none">
          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400" /> Asset Repair Summary
        </h3>
        <div className="space-y-3">
          {assetHistory.slice(0, 3).map((a) => (
            <div key={a.id} className="flex items-center justify-between text-xs leading-none">
              <span className="text-gray-300 font-medium">{a.asset_name}</span>
              <div className="flex items-center gap-3 font-mono">
                <span className="font-bold text-white">
                  {a.cost > 0 ? `₹${Number(a.cost).toLocaleString("en-IN")}` : "No cost"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs list */}
      <div className="rounded-2xl border border-white/5 bg-[#0d0d0d] shadow-2xl overflow-hidden">
        <div className="flex border-b border-white/5 bg-white/[0.01]">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-5 py-4.5 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === id
                  ? "border-b-2 border-blue-500 text-blue-400 bg-blue-500/5"
                  : "text-gray-500 hover:text-gray-300 hover:bg-white/[0.01]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
        <div className="p-5">
          {activeTab === "inspections" && <InspectionsTab inspections={inspections} />}
          {activeTab === "assethistory" && <AssetHistoryTab assetHistory={assetHistory} />}
          {activeTab === "recurring" && <RecurringTasksTab recurringTasks={recurringTasks} />}
        </div>
      </div>
    </div>
  );
}
