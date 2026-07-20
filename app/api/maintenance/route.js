import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");

  if (isDemo) {
    const now = Date.now();
    const mockInspections = [
      { id: "insp-1", title: "Zone A Drainage System Check", zone: "Zone A", frequency: "monthly", status: "overdue", inspector: "Rajan M.", last_inspected: new Date(now - 86400000 * 45).toISOString(), next_due: new Date(now - 86400000 * 15).toISOString(), notes: "Blockage observed near junction 3" },
      { id: "insp-2", title: "Streetlight Grid Inspection – Zone B", zone: "Zone B", frequency: "quarterly", status: "due_soon", inspector: "Seema K.", last_inspected: new Date(now - 86400000 * 80).toISOString(), next_due: new Date(now + 86400000 * 5).toISOString(), notes: null },
      { id: "insp-3", title: "Pothole Patching Audit", zone: "Zone C", frequency: "weekly", status: "completed", inspector: "Demo Worker", last_inspected: new Date(now - 86400000 * 2).toISOString(), next_due: new Date(now + 86400000 * 5).toISOString(), notes: "All major potholes patched" },
      { id: "insp-4", title: "Garbage Bin Sanitation – Zone D", zone: "Zone D", frequency: "weekly", status: "pending", inspector: "Unassigned", last_inspected: null, next_due: new Date(now + 86400000 * 2).toISOString(), notes: null },
    ];

    const mockAssetHistory = [
      { id: "ah-1", asset_name: "Pump Station 3", zone: "Zone A", repair_type: "Motor Replacement", cost: 42500, technician: "Rajan M.", repaired_at: new Date(now - 86400000 * 8).toISOString() },
      { id: "ah-2", asset_name: "LED Streetlight #42", zone: "Zone B", repair_type: "Ballast Repair", cost: 3800, technician: "Seema K.", repaired_at: new Date(now - 86400000 * 15).toISOString() },
      { id: "ah-3", asset_name: "Road Roller RL-07", zone: "Zone C", repair_type: "Tyre Change", cost: 12000, technician: "Arvind P.", repaired_at: new Date(now - 86400000 * 22).toISOString() },
      { id: "ah-4", asset_name: "Garbage Compactor GC-02", zone: "Zone D", repair_type: "Hydraulic Seal Fix", cost: 9500, technician: "Demo Worker", repaired_at: new Date(now - 86400000 * 30).toISOString() },
    ];

    const mockRecurringTasks = [
      { id: "rt-1", title: "Weekly Street Sweeping – Zone A", zone: "Zone A", frequency: "weekly", status: "active", description: "Mechanical sweeping of all main roads", last_run: new Date(now - 86400000 * 2).toISOString(), next_run: new Date(now + 86400000 * 5).toISOString() },
      { id: "rt-2", title: "Monthly Drain Flushing", zone: "Zone B", frequency: "monthly", status: "active", description: "High-pressure flush of all storm drains", last_run: new Date(now - 86400000 * 12).toISOString(), next_run: new Date(now + 86400000 * 18).toISOString() },
      { id: "rt-3", title: "Quarterly Streetlight Test", zone: "All Zones", frequency: "quarterly", status: "paused", description: "Night-time functional test of all LEDs", last_run: new Date(now - 86400000 * 60).toISOString(), next_run: new Date(now + 86400000 * 30).toISOString() },
    ];

    const overdue = mockInspections.filter((i) => i.status === "overdue").length;
    const dueSoon = mockInspections.filter((i) => i.status === "due_soon").length;
    const activeSchedules = mockRecurringTasks.filter((t) => t.status === "active").length;
    const monthlySpend = mockAssetHistory.reduce((sum, a) => sum + (Number(a.cost) || 0), 0);

    return NextResponse.json({
      summary: { overdue, dueSoon, activeSchedules, monthlySpend },
      inspections: mockInspections,
      assetHistory: mockAssetHistory,
      recurringTasks: mockRecurringTasks,
    });
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [
    { data: inspections },
    { data: assetHistory },
    { data: recurringTasks },
  ] = await Promise.all([
    supabase.from("inspections").select("*").order("next_due", { ascending: true }),
    supabase.from("asset_history").select("*").order("repaired_at", { ascending: false }),
    supabase.from("recurring_tasks").select("*").order("next_run", { ascending: true }),
  ]);

  const overdue = (inspections || []).filter((i) => i.status === "overdue").length;
  const dueSoon = (inspections || []).filter((i) => i.status === "due_soon").length;
  const activeSchedules = (recurringTasks || []).filter((t) => t.status === "active").length;
  const monthlySpend = (assetHistory || []).reduce((sum, a) => sum + (Number(a.cost) || 0), 0);

  return NextResponse.json({
    summary: { overdue, dueSoon, activeSchedules, monthlySpend },
    inspections: inspections || [],
    assetHistory: assetHistory || [],
    recurringTasks: recurringTasks || [],
  });
}
