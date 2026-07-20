import db from "@/lib/sqlite";
import { NextResponse } from "next/server";
import { reportEvents } from "@/lib/events";
import { cookies } from "next/headers";
import crypto from "crypto";

function formatTask(row) {
  if (!row) return row;
  const copy = { ...row };
  if (copy.report_id) {
    const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(copy.report_id);
    if (report) {
      if (report.yolo_detections) {
        try {
          report.yolo_detections = JSON.parse(report.yolo_detections);
        } catch {
          report.yolo_detections = null;
        }
      }
      copy.report = report;
    } else {
      copy.report = null;
    }
  }
  return copy;
}

export async function GET(request) {
  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const worker_id = searchParams.get("worker_id");

  try {
    let rows;
    if (worker_id) {
      rows = db.prepare("SELECT * FROM tasks WHERE worker_id = ? ORDER BY assigned_at DESC").all(worker_id).map(formatTask);
    } else {
      rows = db.prepare("SELECT * FROM tasks ORDER BY assigned_at DESC").all().map(formatTask);
    }
    return NextResponse.json(rows);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing task ID" }, { status: 400 });

  const cookieStore = await cookies();
  const loggedIn = cookieStore.get("mock_logged_in")?.value === "true";
  if (!loggedIn) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  const updateData = {};
  if (body.status) updateData.status = body.status;
  if (body.started_at) updateData.started_at = body.started_at;
  if (body.completed_at) updateData.completed_at = body.completed_at;
  if (body.before_image) updateData.before_image = body.before_image;
  if (body.after_image) updateData.after_image = body.after_image;
  if (body.notes) updateData.notes = body.notes;

  if (!Object.keys(updateData).length) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const keys = Object.keys(updateData);
  const setClause = keys.map(k => `"${k}" = ?`).join(", ");
  const values = keys.map(k => updateData[k]);
  values.push(id);

  try {
    const transaction = db.transaction(() => {
      // 1. Update task record
      db.prepare(`UPDATE tasks SET ${setClause} WHERE id = ?`).run(...values);

      // 2. Synchronize report status based on workflow stage
      let reportStatus = null;
      if (body.status === "accepted") {
        reportStatus = "in_progress";
      } else if (body.status === "worker_on_the_way") {
        reportStatus = "in_progress"; // Or custom status if supported by chips
      } else if (body.status === "work_started") {
        reportStatus = "in_progress";
      } else if (body.status === "waiting_for_verification") {
        reportStatus = "waiting_for_verification";
      } else if (body.status === "completed") {
        reportStatus = "resolved";
      } else if (body.status === "rejected") {
        reportStatus = "pending";
      }

      if (reportStatus) {
        db.prepare("UPDATE reports SET status = ? WHERE id = ?").run(reportStatus, task.report_id);
      }

      // 3. Log into assignment history
      db.prepare(`
        INSERT INTO assignment_history (id, report_id, worker_id, status, notes)
        VALUES (?, ?, ?, ?, ?)
      `).run(crypto.randomUUID(), task.report_id, task.worker_id, body.status, body.notes || `Task status updated to ${body.status}`);

      // 4. Handle worker availability & metrics on completion / rejection
      if (body.status === "completed") {
        const worker = db.prepare("SELECT active_task_count, total_completed FROM workers WHERE id = ?").get(task.worker_id);
        if (worker) {
          db.prepare(`
            UPDATE workers
            SET
              active_task_count = ?,
              total_completed = ?,
              availability_status = 'Available',
              is_available = 1
            WHERE id = ?
          `).run(
            Math.max(0, (worker.active_task_count || 0) - 1),
            (worker.total_completed || 0) + 1,
            task.worker_id
          );
        }

        // Calculate and update performance
        const completedTime = body.completed_at || new Date().toISOString();
        const duration = (new Date(completedTime).getTime() - new Date(task.assigned_at).getTime()) / (1000 * 3600); // duration in hours

        const perf = db.prepare("SELECT * FROM worker_performance WHERE worker_id = ?").get(task.worker_id);
        if (perf) {
          const newCount = (perf.completed_count || 0) + 1;
          const newAvg = ((perf.avg_resolution_time || 0) * (perf.completed_count || 0) + duration) / newCount;
          // Randomly simulate a slight rating bump/drop or default to a solid 4.8
          const newRating = Math.max(3.0, Math.min(5.0, (perf.rating || 5.0) + (Math.random() * 0.2 - 0.05)));
          db.prepare(`
            UPDATE worker_performance
            SET avg_resolution_time = ?, completed_count = ?, rating = ?
            WHERE worker_id = ?
          `).run(newAvg, newCount, newRating, task.worker_id);
        }
      } else if (body.status === "rejected") {
        // Release worker so they can receive other tasks
        const worker = db.prepare("SELECT active_task_count FROM workers WHERE id = ?").get(task.worker_id);
        if (worker) {
          db.prepare(`
            UPDATE workers
            SET active_task_count = ?, availability_status = 'Available', is_available = 1
            WHERE id = ?
          `).run(Math.max(0, (worker.active_task_count || 0) - 1), task.worker_id);
        }
      }

      // 5. Send notifications
      const reporter = db.prepare("SELECT reporter_id, title FROM reports WHERE id = ?").get(task.report_id);
      if (reporter) {
        let notificationMsg = "";
        let notificationTitle = "";
        if (body.status === "accepted") {
          notificationTitle = "Report Accepted";
          notificationMsg = `A worker has accepted your report: "${reporter.title}".`;
        } else if (body.status === "worker_on_the_way") {
          notificationTitle = "Worker Dispatch";
          notificationMsg = `Worker is on the way to resolve your report: "${reporter.title}".`;
        } else if (body.status === "waiting_for_verification") {
          notificationTitle = "Work Finished - Verification Pending";
          notificationMsg = `Worker completed repairs on: "${reporter.title}". Awaiting admin verification.`;
        } else if (body.status === "completed") {
          notificationTitle = "Report Resolved";
          notificationMsg = `Your report: "${reporter.title}" has been successfully resolved and closed!`;
        }

        if (notificationTitle && notificationMsg) {
          // Notify Citizen
          db.prepare(`
            INSERT INTO notifications (id, user_id, title, message, type, is_read, metadata)
            VALUES (?, ?, ?, ?, 'status_change', 0, ?)
          `).run(
            crypto.randomUUID(),
            reporter.reporter_id,
            notificationTitle,
            notificationMsg,
            JSON.stringify({ reportId: task.report_id, taskId: task.id })
          );

          // Notify Admins
          const admins = db.prepare("SELECT id FROM profiles WHERE role = 'admin'").all();
          for (const admin of admins) {
            db.prepare(`
              INSERT INTO notifications (id, user_id, title, message, type, is_read, metadata)
              VALUES (?, ?, ?, ?, 'admin_alert', 0, ?)
            `).run(
              crypto.randomUUID(),
              admin.id,
              `Worker Update: ${notificationTitle}`,
              `Report "${reporter.title}" state changed to ${body.status}.`,
              JSON.stringify({ reportId: task.report_id, taskId: task.id })
            );
          }
        }
      }
    });

    transaction();

    // Emit realtime event
    reportEvents.emit("update", { type: "task_updated", id: task.id, worker_id: task.worker_id });

    const updatedTask = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
    return NextResponse.json(formatTask(updatedTask));
  } catch (error) {
    console.error("Failed to update task in SQLite:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
