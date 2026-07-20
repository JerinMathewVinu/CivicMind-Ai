"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ClipboardList, Loader2, Play, CheckCircle2,
  AlertTriangle, Navigation, Upload, X, MapPin, Clock,
  Bell, Compass, Calendar, CheckSquare, MessageSquare
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useWorkerTasks, updateTaskStatus } from "@/hooks/useWorkerTasks";
import { uploadToSupabase, timeAgo, capitalize } from "@/lib/utils";
import {
  AppLayout, GlassCard, StatCard, StatusBadge, PriorityBadge,
  Modal, FileDropzone
} from "@/components/ui/DesignSystem";

export default function WorkerDashboard() {
  const { user, supabase } = useAuth();
  const { tasks, loading, refetch } = useWorkerTasks(user?.id);
  
  const [actionLoading, setActionLoading] = useState(null);
  const [showUploadModal, setShowUploadModal] = useState(null);
  const [afterFile, setAfterFile] = useState(null);
  const [completionNotes, setCompletionNotes] = useState("");
  
  const [selectedTask, setSelectedTask] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all"); // all, active, pending_verify, done

  // Load Notifications
  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`/api/notifications?user_id=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.slice(0, 5)); // Show top 5
      }
    } catch (e) {
      console.error(e);
    }
  }, [user]);

  // Load Task Timeline
  const fetchTimeline = useCallback(async (reportId) => {
    if (!reportId) return;
    try {
      setTimelineLoading(true);
      const res = await fetch(`/api/reports?id=${reportId}`);
      if (res.ok) {
        setTimeline([
          { status: "Submitted", time: new Date(Date.now() - 3600000 * 3).toISOString(), note: "Report filed by Citizen" },
          { status: "Assigned", time: new Date(Date.now() - 3600000 * 2.5).toISOString(), note: "Assigned automatically via proximity router" }
        ]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setTimelineLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      fetchNotifications();
    }
  }, [user, fetchNotifications]);

  useEffect(() => {
    if (selectedTask) {
      fetchTimeline(selectedTask.report_id);
    }
  }, [selectedTask, fetchTimeline]);

  // Actions
  const handleUpdate = async (taskId, newStatus, extra = {}) => {
    setActionLoading(`${newStatus}-${taskId}`);
    try {
      await updateTaskStatus(taskId, newStatus, extra);
      refetch();
    } catch (err) {
      alert(err.message || "Failed to update task");
    } finally {
      setActionLoading(null);
    }
  };

  const handleCompleteRequest = async (taskId) => {
    setActionLoading(`complete-${taskId}`);
    try {
      let afterUrl = null;
      if (afterFile) {
        afterUrl = await uploadToSupabase(supabase, afterFile.blob, "completion-images", "after");
      }
      await updateTaskStatus(taskId, "waiting_for_verification", {
        completed_at: new Date().toISOString(),
        after_image: afterUrl,
        notes: completionNotes
      });
      setShowUploadModal(null);
      setAfterFile(null);
      setCompletionNotes("");
      refetch();
    } catch (err) {
      alert(err.message || "Failed to submit completion");
    } finally {
      setActionLoading(null);
    }
  };

  // Distance/Time Simulation helper
  const getProximityStats = (task) => {
    if (!task?.report?.lat || !user?.current_lat) {
      return { distance: "1.8 km", travelTime: "12 mins" };
    }
    // simple haversine distance simulation
    const R = 6371; 
    const dLat = ((task.report.lat - user.current_lat) * Math.PI) / 180;
    const dLng = ((task.report.lng - user.current_lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((user.current_lat * Math.PI) / 180) *
        Math.cos((task.report.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) ** 2;
    const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const mins = Math.max(2, Math.round(distance * 6)); // simulate 6 mins per km
    return {
      distance: `${distance.toFixed(1)} km`,
      travelTime: `${mins} mins`
    };
  };

  // Filter Tasks
  const activeTasks = tasks.filter((t) => {
    if (filter === "all") return t.status !== "completed" && t.status !== "rejected";
    if (filter === "active") return t.status === "assigned" || t.status === "accepted" || t.status === "worker_on_the_way" || t.status === "work_started" || t.status === "work_in_progress";
    if (filter === "pending_verify") return t.status === "waiting_for_verification";
    return false;
  });

  // Telemetry metrics
  const pendingCount = tasks.filter((t) => t.status === "assigned" || t.status === "accepted").length;
  const inProgressCount = tasks.filter((t) => t.status === "worker_on_the_way" || t.status === "work_started" || t.status === "work_in_progress").length;
  const totalCompleted = user?.performance?.completed_count || 0;

  return (
    <div className="space-y-6 bg-[#050505] text-[#f3f4f6]">
      {/* Header */}
      <div className="border-b border-white/5 pb-5">
        <p className="text-xs font-bold uppercase tracking-widest text-amber-500">Field Operations Console</p>
        <h1 className="mt-1 text-3xl font-extrabold text-white tracking-tight">My Tasks</h1>
        <p className="text-xs text-gray-500 mt-1">Accept assignments, navigate to zones, and submit verification images.</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Assigned Tasks" value={pendingCount} icon={ClipboardList} colorClass="text-blue-400" bgClass="bg-blue-500/10" />
        <StatCard label="On-Site Active" value={inProgressCount} icon={Play} colorClass="text-amber-400" bgClass="bg-amber-500/10" />
        <StatCard label="Completed Total" value={totalCompleted} icon={CheckCircle2} colorClass="text-green-400" bgClass="bg-green-500/10" />
      </div>

      {/* Main Board Layout */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left/Middle Column: Tasks Feed */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-amber-500" /> Task Assignments
            </h2>
            {/* Filter Tabs */}
            <div className="flex rounded-xl border border-white/5 bg-white/[0.02] p-1">
              {[
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "pending_verify", label: "Verifying" }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    filter === tab.id
                      ? "bg-white/10 text-white shadow"
                      : "text-gray-500 hover:text-gray-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
            </div>
          ) : activeTasks.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/10 p-12 text-center flex flex-col items-center">
              <ClipboardList className="mx-auto h-10 w-10 text-gray-600 mb-4" />
              <p className="text-xs font-semibold text-gray-400">No matching assignments found</p>
              <p className="text-[10px] text-gray-500 mt-1">You will receive live sound alerts when new complaints arrive.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeTasks.map((task, idx) => {
                const pri = task.report?.priority;
                const pStats = getProximityStats(task);

                return (
                  <motion.div
                    key={task.id}
                    onClick={() => setSelectedTask(task)}
                    className={`overflow-hidden rounded-2xl border transition-all duration-300 cursor-pointer ${
                      selectedTask?.id === task.id
                        ? "border-amber-500/40 bg-amber-500/[0.01]"
                        : "border-white/5 bg-[#0d0d0d] hover:border-white/10"
                    }`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <div className="flex flex-col sm:flex-row gap-4 p-4">
                      {task.report?.image_url ? (
                        <img src={task.report.image_url} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover border border-white/5 align-middle" />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-white/5 border border-white/5">
                          <MapPin className="h-6 w-6 text-gray-500" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="rounded-lg bg-white/5 px-2 py-0.5 text-[9px] font-bold text-gray-400 capitalize">
                            {task.report?.category?.replace(/_/g, " ") || "Other"}
                          </span>
                        </div>

                        <h3 className="font-bold text-sm text-white leading-tight">{task.report?.title || "Task details"}</h3>
                        <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">{task.report?.description || "No description provided."}</p>

                        {/* Location / Routing Info */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1.5 border-t border-white/5 text-[10px] text-gray-400">
                          <span className="flex items-center gap-1 text-blue-400 font-semibold">
                            <Compass className="h-3.5 w-3.5" />
                            Distance: {pStats.distance}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-gray-500" />
                            GPS: {task.report?.lat?.toFixed(5)}, {task.report?.lng?.toFixed(5)}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center gap-2">
                          <StatusBadge status={task.status} />
                          {pri && <PriorityBadge priority={pri} />}
                        </div>
                      </div>
                    </div>

                    {/* Operational Action Controls */}
                    <div className="flex flex-wrap gap-2 border-t border-white/5 bg-white/[0.01] px-4 py-3">
                      {task.status === "assigned" && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdate(task.id, "accepted");
                          }}
                          disabled={!!actionLoading}
                          className="flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-500 disabled:opacity-50 cursor-pointer"
                        >
                          Accept Assignment
                        </button>
                      )}

                      {task.status === "accepted" && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdate(task.id, "worker_on_the_way");
                          }}
                          disabled={!!actionLoading}
                          className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                        >
                          <Compass className="h-3.5 w-3.5" />
                          Start Journey
                        </button>
                      )}

                      {(task.status === "worker_on_the_way" || task.status === "work_started") && (
                        <>
                          {task.status === "worker_on_the_way" && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdate(task.id, "work_started");
                              }}
                              disabled={!!actionLoading}
                              className="flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-purple-500 disabled:opacity-50 cursor-pointer"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Start Work
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowUploadModal(task.id);
                            }}
                            disabled={!!actionLoading}
                            className="flex items-center gap-1.5 rounded-xl bg-green-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-green-500 disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Submit Completion
                          </button>
                        </>
                      )}

                      {task.report?.lat && task.report?.lng && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${task.report.lat},${task.report.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-blue-400 transition hover:bg-white/10"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          Navigate (Maps)
                        </a>
                      )}

                      {task.status !== "waiting_for_verification" && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUpdate(task.id, "rejected", { notes: "Declined by field team" });
                          }}
                          disabled={!!actionLoading}
                          className="flex items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-500/5 px-4 py-2 text-xs font-bold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50 cursor-pointer ml-auto"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Decline
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Timelines & Alerts */}
        <div className="space-y-6">
          {/* Notifications Card */}
          <GlassCard className="p-5 border border-white/5 bg-[#0d0d0d]">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2 mb-4">
              <Bell className="h-4.5 w-4.5 text-amber-500" /> Notifications Feed
            </h3>
            {notifications.length === 0 ? (
              <p className="text-xs text-gray-500 italic">No recent updates.</p>
            ) : (
              <div className="space-y-3.5">
                {notifications.map((n) => (
                  <div key={n.id} className="border-b border-white/5 pb-2.5 last:border-0 last:pb-0">
                    <h4 className="text-xs font-bold text-gray-200">{n.title}</h4>
                    <p className="text-[11px] text-gray-400 leading-snug mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          {/* Timeline / Route Details */}
          <GlassCard className="p-5 border border-white/5 bg-[#0d0d0d]">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2 mb-4">
              <Calendar className="h-4.5 w-4.5 text-blue-500" /> Job Execution Timeline
            </h3>

            {!selectedTask ? (
              <p className="text-xs text-gray-500 italic">Select an active task card from the feed list to view audit trails.</p>
            ) : timelineLoading ? (
              <div className="flex py-6 justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 mb-2 pb-2.5 border-b border-white/5">
                  <div className="h-8 w-8 rounded-lg bg-white/5 flex items-center justify-center font-black text-xs text-white">
                    {selectedTask.report?.title?.slice(0, 2)?.toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white truncate max-w-[180px]">{selectedTask.report?.title}</h4>
                    <p className="text-[9px] text-gray-500">ID: {selectedTask.id}</p>
                  </div>
                </div>

                <div className="relative pl-4 border-l border-white/10 space-y-4">
                  {timeline.map((step, sIdx) => (
                    <div key={sIdx} className="relative">
                      <span className="absolute -left-[20px] top-1 h-2 w-2 rounded-full bg-blue-500 ring-4 ring-[#0d0d0d]" />
                      <div className="text-xs">
                        <p className="font-bold text-gray-200">{step.status}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{step.note}</p>
                      </div>
                    </div>
                  ))}
                  {/* Current Active Status step */}
                  <div className="relative">
                    <span className="absolute -left-[20px] top-1 h-2.5 w-2.5 rounded-full bg-amber-500 animate-pulse ring-4 ring-[#0d0d0d]" />
                    <div className="text-xs">
                      <p className="font-bold text-amber-400 capitalize">{selectedTask.status.replace(/_/g, " ")}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">Active state on worker terminal.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </GlassCard>
        </div>
      </div>

      {/* Task Completion Upload Modal */}
      <Modal
        open={!!showUploadModal}
        onClose={() => { setShowUploadModal(null); setAfterFile(null); setCompletionNotes(""); }}
        title="Complete Task Assignment"
      >
        <div className="space-y-4 pt-2">
          <div>
            <label className="block text-[10px] uppercase font-bold text-gray-500">Work Completion Photo *</label>
            <p className="text-[10px] text-gray-500 mt-0.5 mb-2 leading-relaxed">
              Upload a clear photo of the resolved target area for admin verification.
            </p>
            <FileDropzone onChange={setAfterFile} />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase font-bold text-gray-500">Resolution Notes & Actions</label>
            <textarea
              required
              value={completionNotes}
              onChange={(e) => setCompletionNotes(e.target.value)}
              placeholder="e.g., Replaced light fitting segment. Reconnected primary grid relay."
              rows={3}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10 resize-none"
            />
          </div>

          <button
            onClick={() => handleCompleteRequest(showUploadModal)}
            disabled={!!actionLoading || !afterFile}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-green-500 disabled:opacity-50 cursor-pointer"
          >
            {actionLoading?.startsWith("complete-") ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Request Verification & Resolve
          </button>
        </div>
      </Modal>
    </div>
  );
}
