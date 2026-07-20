"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Loader2, Users, CheckCircle2, Clock, Trash2, Edit2, ShieldAlert, BookOpen } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AppLayout, StatCard, Modal, GlassCard } from "@/components/ui/DesignSystem";

export default function Workers() {
  const [workers, setWorkers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);

  // Form States
  const [addForm, setAddForm] = useState({
    fullName: "",
    email: "",
    password: "",
    phone: "",
    zone: "",
    employeeId: "",
    role: "",
    departmentIds: [],
    availabilityStatus: "Available"
  });

  const [editForm, setEditForm] = useState({
    fullName: "",
    phone: "",
    zone: "",
    employeeId: "",
    role: "",
    departmentIds: [],
    availabilityStatus: "Available"
  });

  const fetchWorkersAndDepts = useCallback(async () => {
    try {
      setLoading(true);
      const [workerRes, deptRes] = await Promise.all([
        fetch("/api/workers"),
        fetch("/api/departments")
      ]);
      if (!workerRes.ok || !deptRes.ok) throw new Error("Failed to load worker or department records");
      const [workerData, deptData] = await Promise.all([
        workerRes.json(),
        deptRes.json()
      ]);
      setWorkers(workerData);
      setDepartments(deptData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWorkersAndDepts();
  }, [fetchWorkersAndDepts]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/create-worker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create worker");
      }
      setShowAddModal(false);
      setAddForm({
        fullName: "",
        email: "",
        password: "",
        phone: "",
        zone: "",
        employeeId: "",
        role: "",
        departmentIds: [],
        availabilityStatus: "Available"
      });
      fetchWorkersAndDepts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!selectedWorker) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/workers?id=${selectedWorker.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update worker");
      }
      setShowEditModal(false);
      fetchWorkersAndDepts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (workerId) => {
    if (!window.confirm("Are you sure you want to delete this field worker? This action cannot be undone.")) return;
    setDeletingId(workerId);
    try {
      const res = await fetch(`/api/workers?id=${workerId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete worker");
      fetchWorkersAndDepts();
    } catch (err) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeptCheckbox = (deptId, mode = "add") => {
    if (mode === "add") {
      setAddForm((prev) => {
        const list = prev.departmentIds.includes(deptId)
          ? prev.departmentIds.filter((id) => id !== deptId)
          : [...prev.departmentIds, deptId];
        return { ...prev, departmentIds: list };
      });
    } else {
      setEditForm((prev) => {
        const list = prev.departmentIds.includes(deptId)
          ? prev.departmentIds.filter((id) => id !== deptId)
          : [...prev.departmentIds, deptId];
        return { ...prev, departmentIds: list };
      });
    }
  };

  // Stats Counters
  const total = workers.length;
  const available = workers.filter((w) => w.availability_status === "Available").length;
  const busy = workers.filter((w) => w.availability_status === "Busy").length;
  const offline = workers.filter((w) => w.availability_status === "Offline").length;
  const onLeave = workers.filter((w) => w.availability_status === "On Leave").length;

  return (
    <div className="space-y-6 bg-[#050505] text-[#f3f4f6]">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center border-b border-white/5 pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-500">Admin Console</p>
          <h1 className="mt-1 text-3xl font-extrabold text-white tracking-tight">Worker Management</h1>
          <p className="text-xs text-gray-500 mt-1">Register and monitor field personnel, departments, and active task queues.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/10 hover:bg-blue-500 transition-all cursor-pointer self-start sm:self-center"
        >
          <Plus className="h-4 w-4" />
          Add Worker
        </button>
      </div>

      {/* Roster stats row */}
      {!loading && workers.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <StatCard label="Total Roster" value={total} icon={Users} colorClass="text-gray-400" bgClass="bg-white/5" />
          <StatCard label="Available" value={available} icon={CheckCircle2} colorClass="text-green-400" bgClass="bg-green-500/10" />
          <StatCard label="Busy" value={busy} icon={Clock} colorClass="text-amber-400" bgClass="bg-amber-500/10" />
          <StatCard label="Offline" value={offline} icon={Clock} colorClass="text-gray-500" bgClass="bg-white/5" />
          <StatCard label="On Leave" value={onLeave} icon={ShieldAlert} colorClass="text-red-400" bgClass="bg-red-500/10" />
        </div>
      )}

      {/* Worker List */}
      {loading || deletingId ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          {deletingId && <p className="text-xs text-gray-500">Purging officer credentials...</p>}
        </div>
      ) : workers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/10 p-12 text-center flex flex-col items-center">
          <Users className="mx-auto mb-4 h-10 w-10 text-gray-600" />
          <p className="text-xs font-semibold text-gray-400">No field personnel registered yet</p>
          <p className="text-[10px] text-gray-500 mt-1">Tap Add Worker above to initialize an officer profile.</p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {workers.map((worker) => {
            const statusColors = {
              Available: "border-green-500/20 bg-green-500/10 text-green-400",
              Busy: "border-amber-500/20 bg-amber-500/10 text-amber-400",
              Offline: "border-white/10 bg-white/5 text-gray-400",
              "On Leave": "border-red-500/20 bg-red-500/10 text-red-400"
            };

            return (
              <GlassCard key={worker.id} className="p-5 border border-white/5 bg-[#0d0d0d] flex flex-col justify-between hover:border-white/10 transition-all duration-300">
                <div className="space-y-4">
                  {/* Top: Name & Role & Status */}
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="font-extrabold text-white text-base leading-snug">{worker.profile?.full_name || "Unknown Worker"}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{worker.profile?.email}</p>
                    </div>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusColors[worker.availability_status] || "border-white/10 bg-white/5 text-gray-400"}`}>
                      {worker.availability_status}
                    </span>
                  </div>

                  {/* Departments */}
                  <div className="space-y-1">
                    <p className="text-[9px] uppercase font-bold text-gray-500">Departments</p>
                    <div className="flex flex-wrap gap-1.5">
                      {worker.departments && worker.departments.length > 0 ? (
                        worker.departments.map((d) => (
                          <span key={d.id} className="rounded-lg bg-blue-500/10 border border-blue-500/10 px-2 py-0.5 text-[10px] text-blue-400 font-semibold">
                            {d.name}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-gray-500 italic">No assigned departments</span>
                      )}
                    </div>
                  </div>

                  {/* Core details */}
                  <div className="grid grid-cols-2 gap-3 text-xs border-t border-b border-white/5 py-3">
                    <div>
                      <p className="text-[9px] uppercase font-bold text-gray-500">Employee ID</p>
                      <p className="font-semibold text-gray-300 mt-0.5">{worker.employee_id || "Not assigned"}</p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase font-bold text-gray-500">Worker Role</p>
                      <p className="font-semibold text-gray-300 mt-0.5 capitalize">{worker.role || "General Worker"}</p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase font-bold text-gray-500">Working Zone</p>
                      <p className="font-semibold text-gray-300 mt-0.5">{worker.zone || "All Zones"}</p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase font-bold text-gray-500">Phone</p>
                      <p className="font-semibold text-gray-300 mt-0.5">{worker.profile?.phone || "N/A"}</p>
                    </div>
                  </div>

                  {/* Performance stats */}
                  <div className="bg-white/[0.01] border border-white/5 rounded-xl p-2 text-center">
                    <div>
                      <p className="text-[8px] uppercase font-bold text-gray-500">Tasks Completed</p>
                      <p className="text-sm font-extrabold text-white mt-0.5">{worker.performance?.completed_count || 0}</p>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="mt-4 pt-3 border-t border-white/5 flex gap-2 justify-end">
                  <button
                    onClick={() => {
                      setSelectedWorker(worker);
                      setEditForm({
                        fullName: worker.profile?.full_name || "",
                        phone: worker.profile?.phone || "",
                        zone: worker.zone || "",
                        employeeId: worker.employee_id || "",
                        role: worker.role || "",
                        departmentIds: worker.departments?.map((d) => d.id) || [],
                        availabilityStatus: worker.availability_status || "Available"
                      });
                      setShowEditModal(true);
                    }}
                    className="flex items-center gap-1 rounded-lg border border-white/10 hover:bg-white/5 px-2.5 py-1.5 text-xs text-gray-400 hover:text-white transition cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(worker.id)}
                    className="flex items-center gap-1 rounded-lg border border-red-500/10 hover:bg-red-500/10 px-2.5 py-1.5 text-xs text-red-500 transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Add Worker Modal */}
      <Modal open={showAddModal} onClose={() => setShowAddModal(false)} title="Register Field Worker">
        <form onSubmit={handleCreate} className="space-y-4 pt-2">
          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-xs text-red-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Full Name *</label>
              <input
                type="text"
                required
                value={addForm.fullName}
                placeholder="John Doe"
                onChange={(e) => setAddForm({ ...addForm, fullName: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Employee ID</label>
              <input
                type="text"
                value={addForm.employeeId}
                placeholder="e.g. EMP-2026-45"
                onChange={(e) => setAddForm({ ...addForm, employeeId: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Email Address *</label>
              <input
                type="email"
                required
                value={addForm.email}
                placeholder="worker@civicsense.com"
                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Console Password *</label>
              <input
                type="password"
                required
                minLength={6}
                value={addForm.password}
                placeholder="Min. 6 characters"
                onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Phone Number</label>
              <input
                type="tel"
                value={addForm.phone}
                placeholder="+91 98765 43210"
                onChange={(e) => setAddForm({ ...addForm, phone: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Operational Zone</label>
              <input
                type="text"
                value={addForm.zone}
                placeholder="e.g. North District"
                onChange={(e) => setAddForm({ ...addForm, zone: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Designated Role (e.g. Plumber)</label>
              <input
                type="text"
                value={addForm.role}
                placeholder="e.g. Road Repairer"
                onChange={(e) => setFormRole(e.target.value, "add")}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Initial Availability Status</label>
              <select
                value={addForm.availabilityStatus}
                onChange={(e) => setAddForm({ ...addForm, availabilityStatus: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#0d0d0d] px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10 cursor-pointer"
              >
                <option value="Available">Available</option>
                <option value="Busy">Busy</option>
                <option value="Offline">Offline</option>
                <option value="On Leave">On Leave</option>
              </select>
            </div>
          </div>

          {/* Department Multi-Select */}
          <div className="space-y-1.5 pt-1">
            <label className="block text-[10px] uppercase font-bold text-gray-500">Select Department(s) *</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 border border-white/5 bg-white/[0.01] p-3 rounded-xl max-h-36 overflow-y-auto">
              {departments.map((dept) => (
                <div key={dept.id} className="flex items-center gap-2">
                  <input
                    id={`dept-add-${dept.id}`}
                    type="checkbox"
                    checked={addForm.departmentIds.includes(dept.id)}
                    onChange={() => handleDeptCheckbox(dept.id, "add")}
                    className="rounded border-white/10 bg-white/5 text-blue-600 focus:ring-0 cursor-pointer h-4 w-4"
                  />
                  <label htmlFor={`dept-add-${dept.id}`} className="text-xs text-gray-300 capitalize cursor-pointer">
                    {dept.name}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Creating Account..." : "Confirm & Save Officer"}
          </button>
        </form>
      </Modal>

      {/* Edit Worker Modal */}
      <Modal open={showEditModal} onClose={() => setShowEditModal(false)} title="Modify Field Worker">
        <form onSubmit={handleEdit} className="space-y-4 pt-2">
          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-xs text-red-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Full Name *</label>
              <input
                type="text"
                required
                value={editForm.fullName}
                onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Employee ID</label>
              <input
                type="text"
                value={editForm.employeeId}
                onChange={(e) => setEditForm({ ...editForm, employeeId: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Phone Number</label>
              <input
                type="tel"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Operational Zone</label>
              <input
                type="text"
                value={editForm.zone}
                onChange={(e) => setEditForm({ ...editForm, zone: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Designated Role</label>
              <input
                type="text"
                value={editForm.role}
                onChange={(e) => setFormRole(e.target.value, "edit")}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] uppercase font-bold text-gray-500">Availability Status</label>
              <select
                value={editForm.availabilityStatus}
                onChange={(e) => setEditForm({ ...editForm, availabilityStatus: e.target.value })}
                className="w-full rounded-xl border border-white/10 bg-[#0d0d0d] px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10 cursor-pointer"
              >
                <option value="Available">Available</option>
                <option value="Busy">Busy</option>
                <option value="Offline">Offline</option>
                <option value="On Leave">On Leave</option>
              </select>
            </div>
          </div>

          {/* Department Multi-Select */}
          <div className="space-y-1.5 pt-1">
            <label className="block text-[10px] uppercase font-bold text-gray-500">Select Department(s) *</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 border border-white/5 bg-white/[0.01] p-3 rounded-xl max-h-36 overflow-y-auto">
              {departments.map((dept) => (
                <div key={dept.id} className="flex items-center gap-2">
                  <input
                    id={`dept-edit-${dept.id}`}
                    type="checkbox"
                    checked={editForm.departmentIds.includes(dept.id)}
                    onChange={() => handleDeptCheckbox(dept.id, "edit")}
                    className="rounded border-white/10 bg-white/5 text-blue-600 focus:ring-0 cursor-pointer h-4 w-4"
                  />
                  <label htmlFor={`dept-edit-${dept.id}`} className="text-xs text-gray-300 capitalize cursor-pointer">
                    {dept.name}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Updating Account..." : "Confirm & Save Changes"}
          </button>
        </form>
      </Modal>
    </div>
  );

  function setFormRole(val, mode) {
    if (mode === "add") {
      setAddForm({ ...addForm, role: val });
    } else {
      setEditForm({ ...editForm, role: val });
    }
  }
}
