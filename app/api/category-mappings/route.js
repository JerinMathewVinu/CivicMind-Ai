import db from "@/lib/sqlite";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(request) {
  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rows = db.prepare(`
      SELECT cm.category, cm.department_id, d.name as department_name, d.description as department_description
      FROM category_mappings cm
      LEFT JOIN departments d ON cm.department_id = d.id
    `).all();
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

  const { category, departmentId } = body;
  if (!category) return NextResponse.json({ error: "Category is required" }, { status: 400 });

  try {
    db.prepare(`
      INSERT OR REPLACE INTO category_mappings (category, department_id)
      VALUES (?, ?)
    `).run(category, departmentId || null);

    const updated = db.prepare(`
      SELECT cm.category, cm.department_id, d.name as department_name
      FROM category_mappings cm
      LEFT JOIN departments d ON cm.department_id = d.id
      WHERE cm.category = ?
    `).get(category);

    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
