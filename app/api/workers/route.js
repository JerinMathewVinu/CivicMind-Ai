import db from "@/lib/sqlite";
import { NextResponse } from "next/server";
import { reportEvents } from "@/lib/events";
import { cookies } from "next/headers";

function formatWorker(row) {
  if (!row) return row;
  const copy = { ...row };
  copy.is_available = copy.is_available === 1;

  // Fetch linked profile
  const profile = db.prepare("SELECT * FROM profiles WHERE id = ?").get(copy.id);
  copy.profile = profile ? {
    full_name: profile.full_name,
    email: profile.email,
    phone: profile.phone,
    avatar_url: profile.avatar_url,
  } : null;

  // Fetch departments linked to worker
  const workerDepts = db.prepare(`
    SELECT d.id, d.name, d.description
    FROM worker_departments wd
    JOIN departments d ON wd.department_id = d.id
    WHERE wd.worker_id = ?
  `).all(copy.id);
  copy.departments = workerDepts;

  // Fetch performance metrics
  const perf = db.prepare("SELECT * FROM worker_performance WHERE worker_id = ?").get(copy.id);
  copy.performance = perf ? {
    avg_resolution_time: perf.avg_resolution_time,
    rating: perf.rating,
    completed_count: perf.completed_count
  } : { avg_resolution_time: 0.0, rating: 5.0, completed_count: 0 };

  return copy;
}

export async function GET(request) {
  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  try {
    if (id) {
      const row = db.prepare("SELECT * FROM workers WHERE id = ?").get(id);
      if (!row) return NextResponse.json({ error: "Worker not found" }, { status: 404 });
      return NextResponse.json(formatWorker(row));
    }

    const rows = db.prepare("SELECT * FROM workers").all().map(formatWorker);
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request) {
  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing worker ID" }, { status: 400 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const transaction = db.transaction(() => {
      // 1. Update profiles table if fullName or phone are provided
      const profileUpdates = {};
      if (body.fullName !== undefined) profileUpdates.full_name = body.fullName;
      if (body.phone !== undefined) profileUpdates.phone = body.phone;

      if (Object.keys(profileUpdates).length > 0) {
        const keys = Object.keys(profileUpdates);
        const setClause = keys.map(k => `"${k}" = ?`).join(", ");
        const values = keys.map(k => profileUpdates[k]);
        values.push(id);
        db.prepare(`UPDATE profiles SET ${setClause} WHERE id = ?`).run(...values);
      }

      // 2. Update workers table
      const workerUpdates = {};
      if (body.is_available !== undefined) {
        workerUpdates.is_available = body.is_available ? 1 : 0;
      }
      if (body.availability_status !== undefined) {
        workerUpdates.availability_status = body.availability_status;
        workerUpdates.is_available = body.availability_status === "Available" ? 1 : 0;
      }
      if (body.employee_id !== undefined) workerUpdates.employee_id = body.employee_id;
      if (body.role !== undefined) workerUpdates.role = body.role;
      if (body.zone !== undefined) workerUpdates.zone = body.zone;
      if (body.current_lat !== undefined) workerUpdates.current_lat = body.current_lat;
      if (body.current_lng !== undefined) workerUpdates.current_lng = body.current_lng;
      if (body.current_lat !== undefined || body.current_lng !== undefined) {
        workerUpdates.last_location_update = new Date().toISOString();
      }

      if (Object.keys(workerUpdates).length > 0) {
        const keys = Object.keys(workerUpdates);
        const setClause = keys.map(k => `"${k}" = ?`).join(", ");
        const values = keys.map(k => workerUpdates[k]);
        values.push(id);
        db.prepare(`UPDATE workers SET ${setClause} WHERE id = ?`).run(...values);
      }

      // 3. Update worker_departments relations if departmentIds are provided
      if (body.departmentIds && Array.isArray(body.departmentIds)) {
        db.prepare("DELETE FROM worker_departments WHERE worker_id = ?").run(id);
        const insertWorkerDept = db.prepare("INSERT INTO worker_departments (worker_id, department_id) VALUES (?, ?)");
        for (const deptId of body.departmentIds) {
          insertWorkerDept.run(id, deptId);
        }
      }
    });

    transaction();

    // Emit realtime event
    reportEvents.emit("update", { type: "worker_updated", id });

    const worker = db.prepare("SELECT * FROM workers WHERE id = ?").get(id);
    return NextResponse.json(formatWorker(worker));
  } catch (error) {
    console.error("Failed to update worker in SQLite:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing worker ID" }, { status: 400 });

  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  const currentUserRole = cookieStore.get("mock_role")?.value;

  if (!loggedIn || currentUserRole !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const transaction = db.transaction(() => {
      db.prepare("DELETE FROM worker_departments WHERE worker_id = ?").run(id);
      db.prepare("DELETE FROM worker_performance WHERE worker_id = ?").run(id);
      db.prepare("DELETE FROM workers WHERE id = ?").run(id);
      db.prepare("DELETE FROM profiles WHERE id = ?").run(id);
    });

    transaction();

    // Emit realtime event
    reportEvents.emit("update", { type: "worker_deleted", id });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
