"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Edit2, Trash2, Check, Loader2, Briefcase, Layers, Sliders, ToggleLeft, ToggleRight } from "lucide-react";
import { AppLayout, GlassCard, Modal, StatCard } from "@/components/ui/DesignSystem";

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [mappings, setMappings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState(null);

  // Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedDept, setSelectedDept] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form States
  const [addForm, setAddForm] = useState({ name: "", description: "" });
  const [editForm, setEditForm] = useState({ name: "", description: "", enabled: true });

  // Fetch Data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [deptRes, mapRes] = await Promise.all([
        fetch("/api/departments"),
        fetch("/api/category-mappings")
      ]);

      if (!deptRes.ok || !mapRes.ok) throw new Error("Failed to load departments or category mappings");

      const [deptData, mapData] = await Promise.all([
        deptRes.json(),
        mapRes.json()
      ]);

      setDepartments(deptData);
      setMappings(mapData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Add Department
  const handleAddDept = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm)
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create department");
      }
      setAddForm({ name: "", description: "" });
      setShowAddModal(false);
      fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Edit Department
  const handleEditDept = async (e) => {
    e.preventDefault();
    if (!selectedDept) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/departments?id=${selectedDept.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name,
          description: editForm.description,
          enabled: editForm.enabled
        })
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update department");
      }
      setShowEditModal(false);
      fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Toggle Department Enable/Disable
  const handleToggleEnable = async (dept) => {
    try {
      const res = await fetch(`/api/departments?id=${dept.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !dept.enabled })
      });
      if (!res.ok) throw new Error("Failed to toggle status");
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Delete Department
  const handleDeleteDept = async (id) => {
    if (!window.confirm("Are you sure you want to delete this department? Associated mappings and worker attachments will be removed.")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/departments?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete department");
      fetchData();
    } catch (err) {
      alert(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  // Update Category Mapping
  const handleUpdateMapping = async (category, departmentId) => {
    try {
      const res = await fetch("/api/category-mappings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, departmentId })
      });
      if (!res.ok) throw new Error("Failed to update mapping");
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const enabledCount = departments.filter((d) => d.enabled).length;
  const disabledCount = departments.filter((d) => !d.enabled).length;

  return (
    <div className="space-y-6 bg-[#050505] text-[#f3f4f6]">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center border-b border-white/5 pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-500">Admin Console</p>
          <h1 className="mt-1 text-3xl font-extrabold text-white tracking-tight text-glow-blue">Departments</h1>
          <p className="text-xs text-gray-500 mt-1">Configure municipal departments and automate issue routing categories.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4.5 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-600/10 hover:bg-blue-500 transition-all cursor-pointer self-start sm:self-center"
        >
          <Plus className="h-4 w-4" />
          Add Department
        </button>
      </div>

      {/* Stats Cards */}
      {!loading && departments.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <StatCard label="Total Departments" value={departments.length} icon={Briefcase} colorClass="text-gray-400" bgClass="bg-white/5" />
          <StatCard label="Active" value={enabledCount} icon={Check} colorClass="text-green-400" bgClass="bg-green-500/10" />
          <StatCard label="Disabled" value={disabledCount} icon={Trash2} colorClass="text-red-400" bgClass="bg-red-500/10" />
        </div>
      )}

      {loading ? (
        <div className="flex h-64 flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          <p className="text-xs text-gray-500">Syncing database states...</p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Departments List (2/3 width) */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="h-5 w-5 text-blue-500" /> Municipal Divisions
            </h2>

            {departments.length === 0 ? (
              <GlassCard className="p-8 text-center text-gray-500 border border-white/5 bg-[#0d0d0d]">
                No departments registered yet. Use Add Department above.
              </GlassCard>
            ) : (
              <div className="space-y-4">
                {departments.map((dept) => (
                  <GlassCard
                    key={dept.id}
                    className={`p-5 border flex flex-col justify-between sm:flex-row sm:items-center gap-4 transition-all duration-300 ${
                      dept.enabled ? "border-white/5 bg-white/[0.02]" : "border-red-500/10 bg-red-500/[0.01] opacity-75"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${dept.enabled ? "bg-green-500" : "bg-red-500"}`} />
                        <h3 className="font-semibold text-white text-sm">{dept.name}</h3>
                      </div>
                      <p className="mt-1.5 text-xs text-gray-400 leading-relaxed max-w-xl">{dept.description || "No description provided."}</p>
                    </div>

                    <div className="flex items-center gap-3.5 self-end sm:self-center">
                      {/* Enable/Disable Toggle */}
                      <button
                        onClick={() => handleToggleEnable(dept)}
                        title={dept.enabled ? "Disable Department" : "Enable Department"}
                        className="text-gray-400 hover:text-white transition-colors cursor-pointer"
                      >
                        {dept.enabled ? (
                          <ToggleRight className="h-6 w-6 text-green-500" />
                        ) : (
                          <ToggleLeft className="h-6 w-6 text-gray-600" />
                        )}
                      </button>

                      {/* Edit Button */}
                      <button
                        onClick={() => {
                          setSelectedDept(dept);
                          setEditForm({ name: dept.name, description: dept.description || "", enabled: dept.enabled === 1 });
                          setShowEditModal(true);
                        }}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-white/5 hover:text-white transition cursor-pointer"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>

                      {/* Delete Button */}
                      <button
                        onClick={() => handleDeleteDept(dept.id)}
                        disabled={deletingId === dept.id}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </div>

          {/* YOLO Category Mappings (1/3 width) */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Sliders className="h-5 w-5 text-blue-500" /> Auto-Routing Matrix
            </h2>

            <GlassCard className="p-5 border border-white/5 bg-[#0d0d0d]">
              <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-4">
                Map issue types to municipal departments
              </p>
              <div className="space-y-4.5">
                {mappings.map((map) => (
                  <div key={map.category} className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-gray-300 capitalize">
                        {map.category.replace(/_/g, " ")}
                      </span>
                    </div>

                    <select
                      value={map.department_id || ""}
                      onChange={(e) => handleUpdateMapping(map.category, e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-[#050505] px-3.5 py-2.5 text-xs text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10 cursor-pointer"
                    >
                      <option value="" className="text-gray-500">Unassigned (General Queue)</option>
                      {departments
                        .filter((d) => d.enabled)
                        .map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                    </select>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      {/* Add Department Modal */}
      <Modal open={showAddModal} onClose={() => setShowAddModal(false)} title="Create Department">
        <form onSubmit={handleAddDept} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase font-bold text-gray-500">Department Name *</label>
            <input
              type="text"
              required
              value={addForm.name}
              placeholder="e.g. Electrical Department"
              onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase font-bold text-gray-500">Scope description</label>
            <textarea
              value={addForm.description}
              placeholder="e.g. Handles street light bulb segment failure, broken traffic signals..."
              rows={3}
              onChange={(e) => setAddForm({ ...addForm, description: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Saving Division..." : "Confirm & Save Department"}
          </button>
        </form>
      </Modal>

      {/* Edit Department Modal */}
      <Modal open={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Department">
        <form onSubmit={handleEditDept} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase font-bold text-gray-500">Department Name *</label>
            <input
              type="text"
              required
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase font-bold text-gray-500">Scope description</label>
            <textarea
              value={editForm.description}
              rows={3}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/10 resize-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              id="edit-dept-enabled"
              type="checkbox"
              checked={editForm.enabled}
              onChange={(e) => setEditForm({ ...editForm, enabled: e.target.checked })}
              className="rounded border-white/10 bg-white/5 text-blue-600 focus:ring-0 cursor-pointer h-4 w-4"
            />
            <label htmlFor="edit-dept-enabled" className="text-xs font-semibold text-gray-300 cursor-pointer">
              Division Active / Accepting Tasks
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Updating Division..." : "Confirm & Save Changes"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
