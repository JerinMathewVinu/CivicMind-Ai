"use client";

import { useState, useEffect } from "react";
import {
  Megaphone, MessageSquare, CalendarDays, Users, CheckCircle2,
  Clock, Wifi, Plus, AlertTriangle, Info, Sparkles, Loader2, Send
} from "lucide-react";
import { timeAgo } from "@/lib/utils";
import { useReports } from "@/hooks/useReports";
import { useWorkers } from "@/hooks/useWorkers";
import {
  AppLayout, GlassCard, StatCard
} from "@/components/ui/DesignSystem";

const TYPE_CONFIG = {
  alert:   { label: "Alert",   icon: AlertTriangle, badge: "bg-red-500/10 text-red-400 border border-red-500/20" },
  update:  { label: "Update",  icon: Info,          badge: "bg-blue-500/10 text-blue-400 border border-blue-500/20" },
  feature: { label: "Feature", icon: Sparkles,      badge: "bg-purple-500/10 text-purple-400 border border-purple-500/20" },
};

const TOWN_HALLS = [
  { id: 1, title: "Q2 Infrastructure Review",        date: "April 20, 2026", time: "6:00 PM", location: "Town Hall, Zone A",   attendees: 34, status: "upcoming" },
  { id: 2, title: "Monsoon Preparedness Briefing",   date: "May 5, 2026",   time: "5:30 PM", location: "Community Centre, Zone B", attendees: 52, status: "upcoming" },
  { id: 3, title: "Streetlight Drive – Q1 Results",  date: "March 15, 2026", time: "6:00 PM", location: "Virtual (Google Meet)", attendees: 68, status: "completed" },
];

const TABS = [
  { id: "announcements", label: "Announcements", icon: Megaphone },
  { id: "feedback",      label: "Feedback",      icon: MessageSquare },
  { id: "townhalls",     label: "Town Halls",    icon: CalendarDays },
];

function AnnouncementsTab() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", message: "", type: "update" });
  const [posting, setPosting] = useState(false);

  const load = () => {
    setLoading(true);
    fetch("/api/announcements")
      .then((r) => r.json())
      .then((d) => setAnnouncements(d.announcements || []))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const post = async () => {
    if (!form.title.trim()) return;
    setPosting(true);
    await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm({ title: "", message: "", type: "update" });
    setShowForm(false);
    load();
    setPosting(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-500">{announcements.length} announcement{announcements.length !== 1 ? "s" : ""}</p>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" /> New Announcement
        </button>
      </div>

      {showForm && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.01] p-5 space-y-4 shadow-xl">
          <h3 className="font-bold text-white text-sm">Publish Announcement</h3>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="md:col-span-2 space-y-1">
              <input
                type="text"
                placeholder="Title *"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <select
              value={form.type}
              onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
              className="rounded-xl border border-white/10 bg-[#0d0d0d] px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10 cursor-pointer"
            >
              <option value="update">Update</option>
              <option value="alert">Alert</option>
              <option value="feature">Feature</option>
            </select>
          </div>
          <textarea
            placeholder="Message (optional)"
            value={form.message}
            onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
            rows={3}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-gray-500 outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10 resize-none"
          />
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => setShowForm(false)}
              className="rounded-xl px-4.5 py-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors cursor-pointer"
            >Cancel</button>
            <button
              onClick={post}
              disabled={posting || !form.title.trim()}
              className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4.5 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer transition-all"
            >
              {posting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Publish
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
        </div>
      ) : announcements.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center">
          <Megaphone className="mx-auto mb-2 h-8 w-8 text-gray-600" />
          <p className="text-xs font-semibold text-gray-500">No announcements posted yet</p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((a) => {
            const cfg = TYPE_CONFIG[a.type] || TYPE_CONFIG.update;
            const Icon = cfg.icon;
            return (
              <div key={a.id} className="rounded-2xl border border-white/5 bg-[#0d0d0d] p-4 shadow-xl">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 border border-white/5 text-gray-400">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-sm text-white leading-tight">{a.title}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${cfg.badge}`}>{cfg.label}</span>
                    </div>
                    {a.message && <p className="mt-2 text-xs text-gray-400 leading-relaxed">{a.message}</p>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FeedbackTab() {
  const feedbackItems = [
    { id: 1, author: "Priya M.", message: "Response times have improved a lot this month. Thank you!", rating: 5, date: "2 days ago" },
    { id: 2, author: "Rahul K.", message: "The pothole on MG Road was fixed within 3 days. Very impressed!", rating: 5, date: "4 days ago" },
    { id: 3, author: "Anita S.", message: "Would be great to get more frequent status updates via SMS too.", rating: 4, date: "1 week ago" },
    { id: 4, author: "Vikram P.", message: "The new tracking feature is excellent. I can see my report progress in real time.", rating: 5, date: "1 week ago" },
    { id: 5, author: "Deepa N.", message: "Garbage collection has improved but streetlights in Zone C still need attention.", rating: 3, date: "2 weeks ago" },
  ];

  const avgRating = (feedbackItems.reduce((s, f) => s + f.rating, 0) / feedbackItems.length).toFixed(1);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-6 rounded-2xl border border-white/5 bg-[#0d0d0d] p-5 shadow-xl">
        <div className="text-center shrink-0">
          <p className="text-4xl font-black text-amber-500">{avgRating}</p>
          <div className="flex gap-0.5 justify-center mt-1 text-sm text-amber-400">
            {[1,2,3,4,5].map((s) => (
              <span key={s} className={s <= Math.round(avgRating) ? "opacity-100" : "opacity-20"}>★</span>
            ))}
          </div>
          <p className="text-[10px] text-gray-500 mt-1">Average Rating</p>
        </div>
        <div className="h-14 w-px bg-white/5" />
        <div>
          <p className="text-3xl font-extrabold text-white leading-none">{feedbackItems.length}</p>
          <p className="text-xs text-gray-500 mt-1">Total feedback logs</p>
        </div>
      </div>

      <div className="space-y-4">
        {feedbackItems.map((f) => (
          <div key={f.id} className="rounded-2xl border border-white/5 bg-[#0d0d0d] p-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-white">{f.author}</p>
                <div className="flex gap-0.5 mt-1 text-amber-400 text-xs">
                  {[1,2,3,4,5].map((s) => (
                    <span key={s} className={s <= f.rating ? "opacity-100" : "opacity-20"}>★</span>
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-2 text-xs text-gray-400 leading-relaxed">{f.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function TownHallsTab() {
  return (
    <div className="space-y-4">
      <p className="text-xs text-gray-500">Upcoming and past community town halls and meetings.</p>
      <div className="space-y-4">
        {TOWN_HALLS.map((t) => (
          <div key={t.id} className="rounded-2xl border border-white/5 bg-[#0d0d0d] p-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                  t.status === "upcoming" ? "bg-blue-500/10 border-blue-500/25 text-blue-400" : "bg-white/5 border-white/10 text-gray-500"
                }`}>
                  <CalendarDays className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="font-bold text-sm text-white leading-tight">{t.title}</p>
                  <p className="text-[10px] text-gray-400 mt-1">{t.date} at {t.time}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">{t.location}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className={`rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                  t.status === "upcoming" ? "bg-blue-500/10 text-blue-400 border border-blue-500/20" : "bg-white/5 text-gray-500 border border-white/10"
                }`}>
                  {t.status}
                </span>
                <p className="mt-2 text-[10px] text-gray-500">{t.attendees} attendees</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CommunityPage() {
  const [activeTab, setActiveTab] = useState("announcements");
  const { reports } = useReports();
  const { workers } = useWorkers();

  const resolvedThisWeek = reports.filter((r) => {
    if (r.status !== "resolved") return false;
    const d = new Date(r.updated_at);
    const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
    return d > weekAgo;
  }).length;

  const workersOnline = workers.filter((w) => w.is_available).length;
  const activeReporters = [...new Set(reports.map((r) => r.reporter_id).filter(Boolean))].length;

  return (
    <div className="space-y-6 bg-[#050505] text-[#f3f4f6]">
      {/* Header */}
      <div className="border-b border-white/5 pb-5">
        <p className="text-xs font-bold uppercase tracking-widest text-blue-500">Admin Console</p>
        <h1 className="mt-1 text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
          <Megaphone className="h-7 w-7 text-blue-500" /> Community Engagement
        </h1>
        <p className="mt-1 text-xs text-gray-500">
          Post municipal announcements, review citizen feedback, and configure town hall sessions.
        </p>
      </div>

      {/* Summary grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Active Contributors" value={activeReporters} icon={Users} colorClass="text-blue-400" bgClass="bg-blue-500/10" />
        <StatCard label="Resolved This Week" value={resolvedThisWeek} icon={CheckCircle2} colorClass="text-green-400" bgClass="bg-green-500/10" />
        <StatCard label="Avg Resolution Time" value="2.4d" icon={Clock} colorClass="text-orange-400" bgClass="bg-orange-500/10" />
        <StatCard label="Officers Active" value={workersOnline} icon={Wifi} colorClass="text-amber-400" bgClass="bg-amber-500/10" />
      </div>

      {/* Tabs */}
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
          {activeTab === "announcements" && <AnnouncementsTab />}
          {activeTab === "feedback" && <FeedbackTab />}
          {activeTab === "townhalls" && <TownHallsTab />}
        </div>
      </div>
    </div>
  );
}
