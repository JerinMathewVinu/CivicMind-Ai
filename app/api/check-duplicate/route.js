import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const AI_PROVIDER    = process.env.AI_PROVIDER    || "gemini";
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

const RADIUS_DEGREES = 0.001; // ~111m radius

export async function POST(request) {
  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");
  const { reportId, lat, lng, category, description } = await request.json();

  if (!reportId || !lat || !lng || !category) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // In demo mode, skip all Supabase calls — no duplicates in demo data
  if (isDemo) {
    return NextResponse.json({ isDuplicate: false });
  }

  const supabase = await createClient();

  try {
    const { data: nearby } = await supabase
      .from("reports")
      .select("id, description, category")
      .neq("id", reportId)
      .not("status", "in", '("resolved","duplicate")')
      .gte("lat", lat - RADIUS_DEGREES)
      .lte("lat", lat + RADIUS_DEGREES)
      .gte("lng", lng - RADIUS_DEGREES)
      .lte("lng", lng + RADIUS_DEGREES)
      .order("created_at", { ascending: true })
      .limit(10);

    if (!nearby || nearby.length === 0) {
      return NextResponse.json({ isDuplicate: false });
    }

    if (AI_PROVIDER === "yolov8") {
      const aiRes = await fetch(`${AI_SERVICE_URL}/duplicate-check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          report_id:   reportId,
          lat, lng,
          category,
          description: description || "",
          nearby_ids:  nearby.map((r) => r.id),
        }),
      });

      if (!aiRes.ok) {
        console.warn("AI service unavailable for duplicate check — using geo-only fallback");
      } else {
        const result = await aiRes.json();
        if (result.isDuplicate) {
          const duplicateScore = result.similarity ?? null;
          await supabase.from("reports").update({
            status:          "duplicate",
            duplicate_of:    result.duplicateOf,
            duplicate_score: duplicateScore,
          }).eq("id", reportId);
          return NextResponse.json({
            isDuplicate: true,
            duplicateOf: result.duplicateOf,
            similarity:  result.similarity,
          });
        }
        return NextResponse.json({ isDuplicate: false });
      }
    }

    const categoryMatch = nearby.find((r) => r.category === category);
    if (categoryMatch) {
      await supabase.from("reports").update({
        status:       "duplicate",
        duplicate_of: categoryMatch.id,
      }).eq("id", reportId);

      return NextResponse.json({ isDuplicate: true, duplicateOf: categoryMatch.id });
    }

    return NextResponse.json({ isDuplicate: false });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
