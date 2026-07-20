import db from "@/lib/sqlite";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { reportEvents } from "@/lib/events";

export async function POST(request) {
  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  const currentUserRole = cookieStore.get("mock_role")?.value;

  // Authorization Check - Admin only
  if (!loggedIn || currentUserRole !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const {
    fullName,
    email,
    password,
    phone,
    zone,
    employeeId,
    role,
    departmentIds, // Array of department IDs
    availabilityStatus,
  } = body;

  if (!fullName || !email || !password) {
    return NextResponse.json({ error: "Missing required fields (fullName, email, password)" }, { status: 400 });
  }

  const userId = crypto.randomUUID();

  try {
    // 1. Check if email already exists
    const existing = db.prepare("SELECT id FROM profiles WHERE email = ?").get(email);
    if (existing) {
      return NextResponse.json({ error: "A user with this email already exists" }, { status: 400 });
    }

    // 2. Start transaction
    const transaction = db.transaction(() => {
      // 3. Create profile
      db.prepare("INSERT INTO profiles (id, email, full_name, role, password, has_onboarded) VALUES (?, ?, ?, 'worker', ?, 1)").run(userId, email, fullName, password);

      // 4. Create worker record
      const avail = (availabilityStatus || "Available") === "Available" ? 1 : 0;
      db.prepare(`
        INSERT INTO workers (id, zone, is_available, employee_id, role, availability_status)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(userId, zone || null, avail, employeeId || null, role || null, availabilityStatus || "Available");

      // 5. Insert departments mapping
      if (departmentIds && Array.isArray(departmentIds)) {
        const insertWorkerDept = db.prepare(`
          INSERT INTO worker_departments (worker_id, department_id)
          VALUES (?, ?)
        `);
        for (const deptId of departmentIds) {
          insertWorkerDept.run(userId, deptId);
        }
      }

      // 6. Initialize performance profile
      db.prepare(`
        INSERT INTO worker_performance (worker_id, avg_resolution_time, rating, completed_count)
        VALUES (?, 0.0, 5.0, 0)
      `).run(userId);
    });

    transaction();

    // 7. Emit realtime update event
    reportEvents.emit("update", { type: "worker_created", id: userId });

    return NextResponse.json({ success: true, workerId: userId }, { status: 201 });
  } catch (error) {
    console.error("Failed to save worker to SQLite:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
