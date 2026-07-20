import db from "@/lib/sqlite";
import { NextResponse } from "next/server";
import { reportEvents } from "@/lib/events";
import { processReport } from "@/lib/processReport";
import { cookies } from "next/headers";
import crypto from "crypto";

// Keep an in-memory database of mock reports for demo/sandbox mode
let mockReports = [
  {
    id: "dummy-r1",
    title: "Large Pothole near Junction",
    description: "Deep pothole causing vehicle damage. Need immediate patching.",
    category: "pothole",
    status: "pending",
    priority: "high",
    lat: 26.7271,
    lng: 88.3953,
    reporter_id: "dummy-helper-uid",
    image_url: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?w=400&q=80",
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: "dummy-r2",
    title: "Overflowing Garbage Bin",
    description: "Trash not collected for 3 days. Foul smell and stray dogs gathered.",
    category: "garbage",
    status: "in_progress",
    priority: "medium",
    lat: 26.7290,
    lng: 88.3980,
    reporter_id: "dummy-helper-uid",
    image_url: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=400&q=80",
    created_at: new Date(Date.now() - 14400000).toISOString(),
  },
  {
    id: "dummy-r3",
    title: "Broken LED Streetlight",
    description: "Entire street segment is pitch dark, making it unsafe after 7 PM.",
    category: "streetlight",
    status: "resolved",
    priority: "low",
    lat: 26.7250,
    lng: 88.3910,
    reporter_id: "dummy-helper-uid",
    image_url: "https://images.unsplash.com/photo-1509024644558-2f56ce76c490?w=400&q=80",
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
];

function formatReport(row) {
  if (!row) return row;
  const copy = { ...row };
  if (copy.yolo_detections) {
    try {
      copy.yolo_detections = JSON.parse(copy.yolo_detections);
    } catch {
      copy.yolo_detections = null;
    }
  }
  return copy;
}

export async function GET(request) {
  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");

  if (isDemo) {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const reporter_id = searchParams.get("reporter_id");

    let filtered = mockReports;
    if (status) filtered = filtered.filter((r) => r.status === status);
    if (category) filtered = filtered.filter((r) => r.category === category);
    if (reporter_id) filtered = filtered.filter((r) => r.reporter_id === reporter_id);
    return NextResponse.json(filtered);
  }

  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const category = searchParams.get("category");
  const reporter_id = searchParams.get("reporter_id");

  let sql = "SELECT * FROM reports";
  const conditions = [];
  const params = [];

  if (status) {
    conditions.push("status = ?");
    params.push(status);
  }
  if (category) {
    conditions.push("category = ?");
    params.push(category);
  }
  if (reporter_id) {
    conditions.push("reporter_id = ?");
    params.push(reporter_id);
  }

  if (conditions.length > 0) {
    sql += " WHERE " + conditions.join(" AND ");
  }

  sql += " ORDER BY created_at DESC";

  try {
    const rows = db.prepare(sql).all(...params).map(formatReport);
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");
  const body = await request.json();
  const { title, description, category, image_url, voice_url, lat, lng, reporter_id } = body;

  if (isDemo) {
    const newReport = {
      id: `dummy-${Math.random().toString(36).substr(2, 9)}`,
      title,
      description,
      category,
      image_url: image_url || "https://images.unsplash.com/photo-1594818855724-ab260a049e76?w=400&q=80",
      voice_url,
      lat: lat || 26.7271,
      lng: lng || 88.3953,
      reporter_id: reporter_id || "dummy-helper-uid",
      status: "pending",
      priority: "medium",
      created_at: new Date().toISOString(),
    };
    mockReports.unshift(newReport);
    return NextResponse.json({ report: newReport, success: true }, { status: 201 });
  }

  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = cookieStore.get("mock_user_id")?.value;

  const id = crypto.randomUUID();
  const rId = reporter_id || userId;

  try {
    db.prepare(`
      INSERT INTO reports (id, reporter_id, title, description, category, image_url, voice_url, lat, lng, status, priority)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'medium')
    `).run(id, rId, title || "", description || "", category || "other", image_url || null, voice_url || null, lat || null, lng || null);

    const report = formatReport(db.prepare("SELECT * FROM reports WHERE id = ?").get(id));

    // 1. Emit realtime event
    reportEvents.emit("update", { type: "report_created", id: report.id });

    // 2. Start AI analysis and auto-assignment in the background
    processReport(report.id);

    return NextResponse.json({ report, success: true }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing report ID" }, { status: 400 });

  const body = await request.json();
  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");

  if (isDemo) {
    const idx = mockReports.findIndex((r) => r.id === id);
    if (idx === -1) return NextResponse.json({ error: "Report not found" }, { status: 404 });
    
    mockReports[idx] = {
      ...mockReports[idx],
      ...body,
      status: body.status || mockReports[idx].status,
      priority: body.priority || mockReports[idx].priority,
    };
    return NextResponse.json(mockReports[idx]);
  }

  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const allowed = [
    "status", "priority", "category",
    "ai_summary", "ai_category", "ai_priority", "ai_confidence", "ai_suggested_action",
    "yolo_detections", "nlp_category", "nlp_confidence", "xgb_priority_score",
    "severity_score", "duplicate_score", "duplicate_of"
  ];

  const update = {};
  for (const key of allowed) {
    if (key in body) update[key] = body[key];
  }

  if (!Object.keys(update).length) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  const keys = Object.keys(update);
  const setClause = keys.map(k => `"${k}" = ?`).join(", ");
  const values = keys.map(k => {
    if (k === "yolo_detections" && typeof update[k] === "object" && update[k] !== null) {
      return JSON.stringify(update[k]);
    }
    return update[k];
  });
  values.push(id);

  try {
    db.prepare(`UPDATE reports SET ${setClause} WHERE id = ?`).run(...values);
    const data = formatReport(db.prepare("SELECT * FROM reports WHERE id = ?").get(id));

    // Emit realtime event
    reportEvents.emit("update", { type: "report_updated", id });

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
