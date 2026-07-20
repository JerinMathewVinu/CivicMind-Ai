import db from "@/lib/sqlite";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";

export async function GET(request) {
  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  try {
    if (id) {
      const row = db.prepare("SELECT * FROM departments WHERE id = ?").get(id);
      if (!row) return NextResponse.json({ error: "Department not found" }, { status: 404 });
      return NextResponse.json(row);
    }

    const rows = db.prepare("SELECT * FROM departments").all();
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  const currentUserRole = cookieStore.get("mock_role")?.value;

  if (!loggedIn || currentUserRole !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { name, description } = body;
  if (!name) return NextResponse.json({ error: "Department name is required" }, { status: 400 });

  const id = crypto.randomUUID();

  try {
    db.prepare(`
      INSERT INTO departments (id, name, description, enabled)
      VALUES (?, ?, ?, 1)
    `).run(id, name, description || "");

    const newDept = db.prepare("SELECT * FROM departments WHERE id = ?").get(id);
    return NextResponse.json(newDept, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request) {
  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  const currentUserRole = cookieStore.get("mock_role")?.value;

  if (!loggedIn || currentUserRole !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing department ID" }, { status: 400 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const updateFields = {};
  if (body.name !== undefined) updateFields.name = body.name;
  if (body.description !== undefined) updateFields.description = body.description;
  if (body.enabled !== undefined) updateFields.enabled = body.enabled ? 1 : 0;

  if (Object.keys(updateFields).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const keys = Object.keys(updateFields);
  const setClause = keys.map(k => `"${k}" = ?`).join(", ");
  const values = keys.map(k => updateFields[k]);
  values.push(id);

  try {
    db.prepare(`UPDATE departments SET ${setClause} WHERE id = ?`).run(...values);
    const updated = db.prepare("SELECT * FROM departments WHERE id = ?").get(id);
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  const currentUserRole = cookieStore.get("mock_role")?.value;

  if (!loggedIn || currentUserRole !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing department ID" }, { status: 400 });

  try {
    const transaction = db.transaction(() => {
      // Clean up mappings and worker departments
      db.prepare("DELETE FROM worker_departments WHERE department_id = ?").run(id);
      db.prepare("UPDATE category_mappings SET department_id = NULL WHERE department_id = ?").run(id);
      db.prepare("DELETE FROM departments WHERE id = ?").run(id);
    });
    transaction();

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
