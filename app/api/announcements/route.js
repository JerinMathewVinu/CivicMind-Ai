import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDemoUserFromCookies } from "@/lib/demoAuth";
import db from "@/lib/sqlite";
import crypto from "crypto";

// In-memory mock announcements for demo mode
let mockAnnouncements = [
  {
    id: "dummy-a1",
    title: "New Reporting Feature Live",
    message: "Citizens can now attach voice notes to their reports for clearer communication.",
    type: "feature",
    created_by: "dummy-admin-uid",
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "dummy-a2",
    title: "Monsoon Drain Cleaning Drive",
    message: "All Zone B drains will be cleared between April 20–25. Expect minor disruptions.",
    type: "alert",
    created_by: "dummy-admin-uid",
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: "dummy-a3",
    title: "Q1 Resolution Rate: 87%",
    message: "Great work by our field teams. 87% of reported issues resolved within 48 hours.",
    type: "update",
    created_by: "dummy-admin-uid",
    created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
  },
];

export async function GET() {
  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");

  if (isDemo) {
    return NextResponse.json({ announcements: mockAnnouncements });
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = db.prepare("SELECT * FROM announcements ORDER BY created_at DESC").all();
    return NextResponse.json({ announcements: data || [] });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");

  if (isDemo) {
    const cookieStore = await cookies();
    const demoUser = getDemoUserFromCookies(cookieStore);
    if (!demoUser) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { title, message, type } = body;
    if (!title?.trim()) return NextResponse.json({ error: "Title is required" }, { status: 400 });

    const newAnnouncement = {
      id: `dummy-a-${Date.now()}`,
      title: title.trim(),
      message: message?.trim() || "",
      type: type || "update",
      created_by: demoUser.id,
      created_at: new Date().toISOString(),
    };
    mockAnnouncements.unshift(newAnnouncement);
    return NextResponse.json({ announcement: newAnnouncement }, { status: 201 });
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const profile = db.prepare("SELECT role FROM profiles WHERE id = ?").get(user.id);
    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { title, message, type } = body;

    if (!title?.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const id = crypto.randomUUID();
    db.prepare(`
      INSERT INTO announcements (id, title, message, type, created_by)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, title.trim(), message?.trim() || null, type || "update", user.id);

    const data = db.prepare("SELECT * FROM announcements WHERE id = ?").get(id);

    // Broadcast notification to ALL registered profile IDs
    const profiles = db.prepare("SELECT id FROM profiles").all();
    const insertNotif = db.prepare(`
      INSERT INTO notifications (id, user_id, title, message, type, is_read)
      VALUES (?, ?, ?, ?, ?, 0)
    `);

    for (const p of profiles) {
      insertNotif.run(
        crypto.randomUUID(),
        p.id,
        `Broadcast: ${title.trim()}`,
        message?.trim() || "New municipal update posted by admin.",
        type || "update"
      );
    }

    return NextResponse.json({ announcement: data }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
