#!/usr/bin/env node
// Script to retroactively assign pending unassigned reports to available workers
import Database from "better-sqlite3";
import crypto from "crypto";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.resolve(__dirname, "../database/civicmind.db");
const db = new Database(dbPath);
db.pragma("foreign_keys = ON");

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

// Get all pending reports without a task, that have lat/lng and department
const pendingReports = db.prepare(`
  SELECT r.*
  FROM reports r
  LEFT JOIN tasks t ON t.report_id = r.id
  WHERE r.status = 'pending'
    AND t.id IS NULL
    AND r.lat IS NOT NULL
    AND r.lng IS NOT NULL
    AND r.department_id IS NOT NULL
`).all();

console.log(`Found ${pendingReports.length} pending unassigned reports`);

let assigned = 0;
for (const report of pendingReports) {
  // Get available workers for the department
  const availableWorkers = db.prepare(`
    SELECT w.*, p.full_name, p.email
    FROM workers w
    JOIN profiles p ON w.id = p.id
    JOIN worker_departments wd ON w.id = wd.worker_id
    WHERE wd.department_id = ? AND w.availability_status = 'Available'
  `).all(report.department_id);

  if (!availableWorkers || availableWorkers.length === 0) {
    console.log(`No available workers for report ${report.id} (dept: ${report.department_id})`);
    continue;
  }

  // Score workers by proximity and workload
  const scored = availableWorkers.map((w) => {
    let distance = 999;
    if (w.current_lat && w.current_lng) {
      distance = haversineDistance(report.lat, report.lng, w.current_lat, w.current_lng);
    }
    const proximityScore = distance < 999 ? 1 / (1 + distance) : 0;
    const workloadScore = 1 / (1 + (w.active_task_count || 0));
    return { worker: w, score: 0.5 * proximityScore + 0.5 * workloadScore, distance };
  });

  scored.sort((a, b) => b.score - a.score);
  const bestWorker = scored[0].worker;
  const taskId = crypto.randomUUID();

  // Create task
  db.prepare(`
    INSERT INTO tasks (id, report_id, worker_id, assigned_by, status)
    VALUES (?, ?, ?, NULL, 'assigned')
  `).run(taskId, report.id, bestWorker.id);

  // Update report status
  db.prepare("UPDATE reports SET status = 'assigned' WHERE id = ?").run(report.id);

  // Update worker task count
  db.prepare(`
    UPDATE workers
    SET active_task_count = active_task_count + 1
    WHERE id = ?
  `).run(bestWorker.id);

  // Create notification for worker
  db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, type, is_read, metadata)
    VALUES (?, ?, 'New Task Assigned', ?, 'task_assigned', 0, ?)
  `).run(
    crypto.randomUUID(),
    bestWorker.id,
    `You've been assigned: ${report.title}`,
    JSON.stringify({ taskId, reportId: report.id })
  );

  // Log assignment history
  db.prepare(`
    INSERT INTO assignment_history (id, report_id, worker_id, status, notes)
    VALUES (?, ?, ?, 'Assigned', ?)
  `).run(crypto.randomUUID(), report.id, bestWorker.id, `Retroactively assigned to ${bestWorker.full_name} (dept: ${report.department_id})`);

  console.log(`Assigned report "${report.title}" (${report.category}) => ${bestWorker.full_name}`);
  assigned++;
}

console.log(`\nDone! Assigned ${assigned} / ${pendingReports.length} pending reports.`);
