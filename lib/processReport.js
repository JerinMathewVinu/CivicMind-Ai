import db from "./sqlite.js";
import crypto from "crypto";
import { reportEvents } from "./events.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

const DEMO_ANALYSES = {
  pothole: { category: "pothole", priority: "high", confidence: 0.91, summary: "Significant road surface damage detected. Multiple cracks visible with depth suggesting structural deterioration. Immediate repair recommended to prevent vehicle damage.", suggestedAction: "Deploy road repair crew with patching materials. Area should be cordoned off until fixed." },
  garbage: { category: "garbage", priority: "medium", confidence: 0.87, summary: "Waste overflow detected at collection point. Organic material and general waste commingled, creating health and hygiene risk.", suggestedAction: "Schedule immediate waste collection. Increase collection frequency for this zone." },
  streetlight: { category: "streetlight", priority: "medium", confidence: 0.85, summary: "Non-functional streetlight identified. Entire segment dark creating safety risk for pedestrians and drivers.", suggestedAction: "Dispatch electrician to inspect and replace faulty lamp or ballast unit." },
  flooding: { category: "flooding", priority: "critical", confidence: 0.93, summary: "Active water logging observed. Drainage system appears blocked causing surface water accumulation.", suggestedAction: "Urgent: clear drain blockage, deploy water pumps if necessary. Alert traffic management." },
  vandalism: { category: "vandalism", priority: "low", confidence: 0.78, summary: "Property defacement detected. Graffiti or physical damage to public infrastructure observed.", suggestedAction: "Assign maintenance crew for cleaning or repair. Document for municipal records." },
  other: { category: "other", priority: "medium", confidence: 0.72, summary: "General civic issue detected requiring municipal attention. Further inspection recommended.", suggestedAction: "Assign field officer to assess and categorize the issue on-site." },
};

function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function processReport(reportId) {
  console.log(`Starting background processing for report: ${reportId}`);
  try {
    // 1. Get report from SQLite
    const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(reportId);
    if (!report) {
      console.error(`Report ${reportId} not found in database.`);
      return;
    }

    // Set report status to analyzing and notify real-time clients
    db.prepare("UPDATE reports SET status = 'analyzing' WHERE id = ?").run(reportId);
    reportEvents.emit("update", { type: "report_updated", id: reportId });

    let analysis = null;

    const aiProvider = process.env.AI_PROVIDER || "gemini";
    const aiServiceUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";

    // 2. Perform AI analysis
    if (aiProvider === "yolov8") {
      try {
        console.log("Invoking Python AI Service for analysis...");
        const baseUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000";
        const absoluteImageUrl = report.image_url
          ? (report.image_url.startsWith("http") ? report.image_url : `${baseUrl}${report.image_url}`)
          : null;

        const aiRes = await fetch(`${aiServiceUrl}/analyze`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_url: absoluteImageUrl,
            description: report.description || report.title || "",
            category: report.category || null,
          }),
        });

        if (aiRes.ok) {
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
          console.log("Successfully parsed AI service response:", analysis);
        } else {
          console.error(`AI service error: ${aiRes.statusText}`);
        }
      } catch (err) {
        console.error("AI service analysis error, falling back:", err.message);
      }
    } else if (aiProvider === "gemini") {
      const apiKey = process.env.GEMINI_API_KEY;
      const isDummyKey = !apiKey || apiKey.includes("Dummy") || apiKey === "AIzaSyDummyKeyForPrerender";

      if (!isDummyKey) {
        try {
          console.log("Invoking Gemini API for analysis...");
          const genAI = new GoogleGenerativeAI(apiKey);
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

          const parts = [];
          if (report.image_url) {
            try {
              const baseUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000";
              const absoluteImageUrl = report.image_url.startsWith("http") ? report.image_url : `${baseUrl}${report.image_url}`;
              const imgRes = await fetch(absoluteImageUrl);
              const buffer = await imgRes.arrayBuffer();
              const base64 = Buffer.from(buffer).toString("base64");
              const mimeType = imgRes.headers.get("content-type") || "image/jpeg";
              parts.push({ inlineData: { data: base64, mimeType } });
              console.log(`Successfully buffered image: ${absoluteImageUrl}`);
            } catch (e) {
              console.error("Failed to fetch report image for Gemini:", e.message);
            }
          }

          parts.push({
            text: `Analyze this civic issue report and provide a JSON response.\nDescription: ${report.description || report.title || "No description provided"}\n\nRespond with ONLY valid JSON in this format:\n{\n  "category": "pothole|garbage|streetlight|flooding|vandalism|other",\n  "priority": "critical|high|medium|low",\n  "confidence": 0.0 to 1.0,\n  "summary": "Brief analysis of the issue",\n  "suggestedAction": "Recommended action to resolve"\n}`,
          });

          const result = await model.generateContent(parts);
          const text = result.response.text().trim();
          const clean = text.replace(/```json|```/g, "").trim();
          const jsonMatch = clean.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            analysis = JSON.parse(jsonMatch[0]);
            console.log("Successfully parsed Gemini response:", analysis);
          }
        } catch (err) {
          console.error("Gemini analysis error, falling back to rule-based analysis:", err.message);
        }
      } else {
        console.log("No valid Gemini API key configured. Using local keyword analysis fallback.");
      }
    }

    // 3. Fallback to keyword matching if AI failed or wasn't run
    if (!analysis) {
      const desc = `${report.title} ${report.description || ""}`.toLowerCase();
      let category = "other";
      if (desc.includes("pothole") || desc.includes("road") || desc.includes("crack")) category = "pothole";
      else if (desc.includes("garbage") || desc.includes("trash") || desc.includes("waste") || desc.includes("bin")) category = "garbage";
      else if (desc.includes("light") || desc.includes("street")) category = "streetlight";
      else if (desc.includes("flood") || desc.includes("water") || desc.includes("drain")) category = "flooding";
      else if (desc.includes("vandal") || desc.includes("graffiti")) category = "vandalism";

      analysis = DEMO_ANALYSES[category] || DEMO_ANALYSES.other;
      console.log(`Keyword analysis category selected: ${category}`, analysis);
    }

    const finalTitle = analysis.category 
      ? (analysis.category.charAt(0).toUpperCase() + analysis.category.slice(1).replace("_", " ") + " Detected") 
      : "New Report";
    const finalDesc = analysis.summary || "Pending AI Analysis";

    // 4. Deduplication Check (only if coordinates and category exist)
    if (aiProvider === "yolov8" && report.lat && report.lng && analysis.category) {
      try {
        console.log("Checking for duplicate reports...");
        const nearbyCandidates = db.prepare(`
          SELECT id, lat, lng, category, description
          FROM reports
          WHERE category = ? AND status IN ('pending', 'assigned', 'in_progress') AND id != ?
        `).all(analysis.category, reportId);

        const nearbyIds = [];
        for (const candidate of nearbyCandidates) {
          if (candidate.lat && candidate.lng) {
            const dist = haversineDistance(report.lat, report.lng, candidate.lat, candidate.lng);
            if (dist <= 0.5) { // 500 meters
              nearbyIds.push(candidate.id);
            }
          }
        }

        if (nearbyIds.length > 0) {
          const dupRes = await fetch(`${aiServiceUrl}/duplicate-check`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              report_id: reportId,
              lat: report.lat,
              lng: report.lng,
              category: analysis.category,
              description: report.description || report.title || "",
              nearby_ids: nearbyIds,
            }),
          });

          if (dupRes.ok) {
            const dupData = await dupRes.json();
            if (dupData.isDuplicate && dupData.duplicateOf) {
              console.log(`Duplicate found! Current report ${reportId} is a duplicate of ${dupData.duplicateOf}`);
              
              db.prepare(`
                UPDATE reports
                SET
                  title = ?,
                  description = ?,
                  status = 'duplicate',
                  duplicate_of = ?,
                  duplicate_score = ?,
                  category = ?,
                  priority = ?,
                  ai_category = ?,
                  ai_priority = ?,
                  ai_confidence = ?,
                  ai_summary = ?,
                  ai_suggested_action = ?,
                  updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
              `).run(
                finalTitle,
                finalDesc,
                dupData.duplicateOf,
                dupData.similarity || null,
                analysis.category,
                analysis.priority,
                analysis.category,
                analysis.priority,
                analysis.confidence,
                analysis.summary,
                analysis.suggestedAction,
                reportId
              );

              // Increment upvotes of the parent report
              db.prepare("UPDATE reports SET upvotes = upvotes + 1 WHERE id = ?").run(dupData.duplicateOf);

              reportEvents.emit("update", { type: "report_updated", id: reportId });
              reportEvents.emit("update", { type: "report_updated", id: dupData.duplicateOf });

              console.log(`Successfully merged duplicate report ${reportId} into ${dupData.duplicateOf}`);
              return; // Stop processing/auto-assignment for this report
            }
          }
        }
      } catch (err) {
        console.error("Deduplication check error:", err.message);
      }
    }

    // 5. Resolve responsible department from category mappings
    let departmentId = null;
    let departmentName = "General Queue";
    if (analysis.category) {
      const mapping = db.prepare(`
        SELECT cm.department_id, d.name
        FROM category_mappings cm
        LEFT JOIN departments d ON cm.department_id = d.id
        WHERE cm.category = ?
      `).get(analysis.category);
      if (mapping) {
        departmentId = mapping.department_id;
        departmentName = mapping.name || "General Queue";
      }
    }

    db.prepare(`
      UPDATE reports
      SET
        title = ?,
        description = ?,
        ai_category = ?,
        ai_priority = ?,
        ai_confidence = ?,
        ai_summary = ?,
        ai_suggested_action = ?,
        category = ?,
        priority = ?,
        yolo_detections = ?,
        nlp_category = ?,
        nlp_confidence = ?,
        xgb_priority_score = ?,
        severity_score = ?,
        department_id = ?,
        status = 'pending',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      finalTitle,
      finalDesc,
      analysis.category,
      analysis.priority,
      analysis.confidence,
      analysis.summary,
      analysis.suggestedAction,
      analysis.category,
      analysis.priority,
      analysis.yoloDetections ? JSON.stringify(analysis.yoloDetections) : null,
      analysis.nlpCategory || null,
      analysis.nlpConfidence || null,
      analysis.xgbPriorityScore || null,
      analysis.severityScore || null,
      departmentId,
      reportId
    );

    // If critical, create alert
    if (analysis.priority === "critical") {
      db.prepare(`
        INSERT INTO alerts (id, report_id, severity, message, acknowledged)
        VALUES (?, ?, 'critical', ?, 0)
      `).run(crypto.randomUUID(), reportId, `Critical issue detected: ${analysis.summary}`);
    }

    reportEvents.emit("update", { type: "report_updated", id: reportId });

    // 6. Auto-assign Worker from department
    const lat = report.lat;
    const lng = report.lng;

    {
      let workers = [];
      if (departmentId) {
        console.log(`Finding best available worker from department ${departmentName} (${departmentId})`);
        workers = db.prepare(`
          SELECT w.*, p.full_name, p.email
          FROM workers w
          JOIN profiles p ON w.id = p.id
          JOIN worker_departments wd ON w.id = wd.worker_id
          WHERE wd.department_id = ? AND w.availability_status = 'Available'
        `).all(departmentId);
      }

      if (workers && workers.length > 0) {
        const scored = workers.map((w) => {
          let distance = 999;
          if (lat && lng && w.current_lat && w.current_lng) {
            distance = haversineDistance(lat, lng, w.current_lat, w.current_lng);
          }
          const proximityScore = distance < 999 ? 1 / (1 + distance) : 0;
          const workloadScore = 1 / (1 + (w.active_task_count || 0));
          return { worker: w, score: 0.5 * proximityScore + 0.5 * workloadScore, distance };
        });

        // Sort by score desc, then by total completed asc (tie breaker)
        scored.sort((a, b) => {
          if (Math.abs(a.score - b.score) < 0.01) {
            return (a.worker.total_completed || 0) - (b.worker.total_completed || 0);
          }
          return b.score - a.score;
        });

        const bestWorker = scored[0].worker;
        const taskId = crypto.randomUUID();

        // Create task
        db.prepare(`
          INSERT INTO tasks (id, report_id, worker_id, assigned_by, status)
          VALUES (?, ?, ?, ?, 'assigned')
        `).run(taskId, reportId, bestWorker.id, report.reporter_id);

        // Update report status to assigned
        db.prepare("UPDATE reports SET status = 'assigned' WHERE id = ?").run(reportId);

        // Update worker active task count and change availability status to 'Busy'
        db.prepare(`
          UPDATE workers 
          SET active_task_count = active_task_count + 1, availability_status = 'Busy', is_available = 0 
          WHERE id = ?
        `).run(bestWorker.id);

        // Insert notification for the worker
        db.prepare(`
          INSERT INTO notifications (id, user_id, title, message, type, is_read, metadata)
          VALUES (?, ?, 'New Task Assigned', ?, 'task_assigned', 0, ?)
        `).run(
          crypto.randomUUID(),
          bestWorker.id,
          `You've been assigned: ${report.title}`,
          JSON.stringify({ taskId, reportId })
        );

        // Log assignment history
        db.prepare(`
          INSERT INTO assignment_history (id, report_id, worker_id, status, notes)
          VALUES (?, ?, ?, 'Assigned', ?)
        `).run(crypto.randomUUID(), reportId, bestWorker.id, `Automatically assigned to ${bestWorker.full_name} (${departmentName})`);

        console.log(`Successfully assigned report ${reportId} to worker ${bestWorker.id} (${bestWorker.full_name})`);
      } else {
        console.log(`No available workers in department ${departmentName}. Added report ${reportId} to department queue.`);
        // Notify admin that a report is waiting in the queue
        const admins = db.prepare("SELECT id FROM profiles WHERE role = 'admin'").all();
        for (const admin of admins) {
          db.prepare(`
            INSERT INTO notifications (id, user_id, title, message, type, is_read, metadata)
            VALUES (?, ?, 'Unassigned Report in Queue', ?, 'queue_alert', 0, ?)
          `).run(
            crypto.randomUUID(),
            admin.id,
            `Report "${report.title}" needs manual worker assignment for department: ${departmentName}`,
            JSON.stringify({ reportId })
          );
        }
      }
    }

    // Trigger final live update event to refresh everything
    reportEvents.emit("update", { type: "report_assigned", id: reportId });

  } catch (err) {
    console.error("Error processing report in background:", err);
    try {
      db.prepare("UPDATE reports SET status = 'pending' WHERE id = ?").run(reportId);
      reportEvents.emit("update", { type: "report_updated", id: reportId });
    } catch {}
  }
}
