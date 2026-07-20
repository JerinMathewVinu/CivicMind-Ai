import db from "@/lib/sqlite";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

// Mock notifications in demo mode
let mockNotifications = [
  {
    id: "dummy-n1",
    user_id: "dummy-helper-uid",
    title: "Task Assigned",
    message: "A worker has been assigned to your pothole report.",
    is_read: false,
    created_at: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: "dummy-n2",
    user_id: "dummy-helper-uid",
    title: "Welcome to CivicMind",
    message: "Thank you for joining our civic issue reporting platform!",
    is_read: true,
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
];

function formatNotification(row) {
  if (!row) return row;
  const copy = { ...row };
  copy.is_read = copy.is_read === 1;
  if (copy.metadata) {
    try {
      copy.metadata = JSON.parse(copy.metadata);
    } catch {
      copy.metadata = null;
    }
  }
  return copy;
}

export async function GET(request) {
  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");

  if (isDemo) {
    const { searchParams } = new URL(request.url);
    const user_id = searchParams.get("user_id");
    const filtered = user_id
      ? mockNotifications.filter((n) => n.user_id === user_id)
      : mockNotifications;
    return NextResponse.json(filtered);
  }

  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const user_id = searchParams.get("user_id");
  if (!user_id) return NextResponse.json({ error: "Missing user_id" }, { status: 400 });

  try {
    const rows = db.prepare(`
      SELECT * FROM notifications
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 50
    `).all(user_id).map(formatNotification);

    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request) {
  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const user_id = searchParams.get("user_id");
  const mark_all = searchParams.get("mark_all");

  const { is_read } = await request.json();
  const isReadInt = is_read ? 1 : 0;

  if (isDemo) {
    if (mark_all === "true") {
      mockNotifications = mockNotifications.map((n) => ({ ...n, is_read }));
    } else if (id) {
      mockNotifications = mockNotifications.map((n) =>
        n.id === id ? { ...n, is_read } : n
      );
    }
    return NextResponse.json({ success: true });
  }

  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    if (mark_all === "true" && user_id) {
      db.prepare("UPDATE notifications SET is_read = ? WHERE user_id = ?").run(isReadInt, user_id);
      return NextResponse.json({ success: true });
    }

    if (id) {
      db.prepare("UPDATE notifications SET is_read = ? WHERE id = ?").run(isReadInt, id);
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Missing id or user_id" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
