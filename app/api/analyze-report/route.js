import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { reportEvents } from "@/lib/events";

const AI_PROVIDER = process.env.AI_PROVIDER || "gemini";
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

// Demo mode mock analyses per category
const DEMO_ANALYSES = {
  pothole: { category: "pothole", priority: "high", confidence: 0.91, summary: "Significant road surface damage detected. Multiple cracks visible with depth suggesting structural deterioration. Immediate repair recommended to prevent vehicle damage.", suggestedAction: "Deploy road repair crew with patching materials. Area should be cordoned off until fixed." },
  garbage: { category: "garbage", priority: "medium", confidence: 0.87, summary: "Waste overflow detected at collection point. Organic material and general waste commingled, creating health and hygiene risk.", suggestedAction: "Schedule immediate waste collection. Increase collection frequency for this zone." },
  streetlight: { category: "streetlight", priority: "medium", confidence: 0.85, summary: "Non-functional streetlight identified. Entire segment dark creating safety risk for pedestrians and drivers.", suggestedAction: "Dispatch electrician to inspect and replace faulty lamp or ballast unit." },
  flooding: { category: "flooding", priority: "critical", confidence: 0.93, summary: "Active water logging observed. Drainage system appears blocked causing surface water accumulation.", suggestedAction: "Urgent: clear drain blockage, deploy water pumps if necessary. Alert traffic management." },
  vandalism: { category: "vandalism", priority: "low", confidence: 0.78, summary: "Property defacement detected. Graffiti or physical damage to public infrastructure observed.", suggestedAction: "Assign maintenance crew for cleaning or repair. Document for municipal records." },
  other: { category: "other", priority: "medium", confidence: 0.72, summary: "General civic issue detected requiring municipal attention. Further inspection recommended.", suggestedAction: "Assign field officer to assess and categorize the issue on-site." },
};

export async function POST(request) {
  const isDemo = process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("dummy-project");
  const { reportId, imageUrl, description } = await request.json();
  if (!reportId) return NextResponse.json({ error: "Missing reportId" }, { status: 400 });

  if (isDemo) {
    // Determine category from description keywords
    const desc = (description || "").toLowerCase();
    let category = "other";
    if (desc.includes("pothole") || desc.includes("road") || desc.includes("crack")) category = "pothole";
    else if (desc.includes("garbage") || desc.includes("trash") || desc.includes("waste")) category = "garbage";
    else if (desc.includes("light") || desc.includes("street")) category = "streetlight";
    else if (desc.includes("flood") || desc.includes("water") || desc.includes("drain")) category = "flooding";
    else if (desc.includes("vandal") || desc.includes("graffiti")) category = "vandalism";

    const analysis = DEMO_ANALYSES[category] || DEMO_ANALYSES.other;

    // Persist AI fields into mock reports so admin UI reflects the result after refetch
    try {
      const baseUrl = "http://localhost:" + (process.env.PORT || "3002");
      await fetch(`${baseUrl}/api/reports?id=${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ai_summary: analysis.summary,
          ai_confidence: analysis.confidence,
          ai_category: analysis.category,
          ai_priority: analysis.priority,
          ai_suggested_action: analysis.suggestedAction,
          category: analysis.category,
          priority: analysis.priority,
          status: "pending",
        }),
      });
    } catch {
      // Non-blocking — page will still show the result
    }

    return NextResponse.json({ success: true, analysis, provider: "demo" });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await supabase.from("reports").update({ status: "analyzing" }).eq("id", reportId);

    let analysis;

    if (AI_PROVIDER === "yolov8") {
      const aiRes = await fetch(`${AI_SERVICE_URL}/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_url: imageUrl, description: description || "" }),
      });
      if (!aiRes.ok) throw new Error(`AI service error: ${aiRes.statusText}`);
      const aiData = await aiRes.json();

      analysis = {
        category:        aiData.category,
        priority:        aiData.priority,
        confidence:      aiData.confidence,
        summary:         aiData.summary,
        suggestedAction: aiData.suggestedAction,
        yoloDetections:  aiData.yolo_detections,
        nlpCategory:     aiData.nlp_category,
        nlpConfidence:   aiData.nlp_confidence,
        xgbPriorityScore:aiData.xgb_priority_score,
        severityScore:   aiData.severity_score,
      };

    } else {
      try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey || apiKey.includes("Dummy") || apiKey === "AIzaSyDummyKeyForPrerender") {
          throw new Error("Dummy Gemini API Key configured");
        }

        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

        const parts = [];
        if (imageUrl) {
          try {
            const imgRes = await fetch(imageUrl);
            const buffer = await imgRes.arrayBuffer();
            const base64 = Buffer.from(buffer).toString("base64");
            const mimeType = imgRes.headers.get("content-type") || "image/jpeg";
            parts.push({ inlineData: { data: base64, mimeType } });
          } catch { /* continue without image */ }
        }

        parts.push({
          text: `Analyze this civic issue report and provide a JSON response.\nDescription: ${description || "No description provided"}\n\nRespond with ONLY valid JSON in this format:\n{\n  "category": "pothole|garbage|streetlight|flooding|vandalism|other",\n  "priority": "critical|high|medium|low",\n  "confidence": 0.0 to 1.0,\n  "summary": "Brief analysis of the issue",\n  "suggestedAction": "Recommended action to resolve"\n}`,
        });

        const result = await model.generateContent(parts);
        const text = result.response.text().trim();
        const clean = text.replace(/```json|```/g, "").trim();
        const jsonMatch = clean.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error("Failed to parse AI response");
        analysis = JSON.parse(jsonMatch[0]);
      } catch (err) {
        console.warn("Gemini API call failed, using local keyword analysis fallback:", err.message);
        const desc = (description || "").toLowerCase();
        let category = "other";
        if (desc.includes("pothole") || desc.includes("road") || desc.includes("crack")) category = "pothole";
        else if (desc.includes("garbage") || desc.includes("trash") || desc.includes("waste") || desc.includes("bin")) category = "garbage";
        else if (desc.includes("light") || desc.includes("street")) category = "streetlight";
        else if (desc.includes("flood") || desc.includes("water") || desc.includes("drain")) category = "flooding";
        else if (desc.includes("vandal") || desc.includes("graffiti")) category = "vandalism";

        analysis = DEMO_ANALYSES[category] || DEMO_ANALYSES.other;
      }
    }

    const dbUpdate = {
      ai_category:         analysis.category,
      ai_priority:         analysis.priority,
      ai_confidence:       analysis.confidence,
      ai_summary:          analysis.summary,
      ai_suggested_action: analysis.suggestedAction,
      category:            analysis.category,
      priority:            analysis.priority,
      status:              "pending",
    };

    if (analysis.yoloDetections   !== undefined) dbUpdate.yolo_detections    = analysis.yoloDetections;
    if (analysis.nlpCategory      !== undefined) dbUpdate.nlp_category       = analysis.nlpCategory;
    if (analysis.nlpConfidence    !== undefined) dbUpdate.nlp_confidence     = analysis.nlpConfidence;
    if (analysis.xgbPriorityScore !== undefined) dbUpdate.xgb_priority_score = analysis.xgbPriorityScore;
    if (analysis.severityScore    !== undefined) dbUpdate.severity_score     = analysis.severityScore;

    await supabase.from("reports").update(dbUpdate).eq("id", reportId);

    if (analysis.priority === "critical") {
      await supabase.from("alerts").insert({
        report_id: reportId,
        severity:  "critical",
        message:   `Critical issue detected: ${analysis.summary}`,
      });
    }

    // Emit realtime event
    reportEvents.emit("update", { type: "report_analyzed", id: reportId });

    return NextResponse.json({ success: true, analysis, provider: AI_PROVIDER });
  } catch (error) {
    await supabase.from("reports").update({ status: "pending" }).eq("id", reportId);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
