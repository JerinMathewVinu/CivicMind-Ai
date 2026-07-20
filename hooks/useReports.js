"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

export function useReports(filters = {}) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.status) params.set("status", filters.status);
      if (filters.category) params.set("category", filters.category);
      if (filters.reporterId) params.set("reporter_id", filters.reporterId);

      const res = await fetch(`/api/reports?${params}`);
      if (!res.ok) throw new Error("Failed to fetch reports");
      const data = await res.json();
      setReports(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters.status, filters.category, filters.reporterId]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Realtime SSE subscription
  useEffect(() => {
    const eventSource = new EventSource("/api/realtime");

    eventSource.onmessage = (event) => {
      try {
        console.log("Realtime report change event received, refetching reports...");
        fetchReports();
      } catch (err) {
        console.error("Error parsing realtime report message:", err);
      }
    };

    eventSource.onerror = (err) => {
      console.warn("EventSource connection lost, closing stream:", err);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [fetchReports]);

  return { reports, loading, error, refetch: fetchReports };
}

export function useReportStats(reports) {
  return useMemo(() => {
    const total = reports.length;
    const pending = reports.filter((r) => r.status === "pending").length;
    const assigned = reports.filter((r) => r.status === "assigned").length;
    const inProgress = reports.filter((r) => r.status === "in_progress").length;
    const resolved = reports.filter((r) => r.status === "resolved").length;

    const byCategory = {};
    const byPriority = {};
    reports.forEach((r) => {
      if (r.category) byCategory[r.category] = (byCategory[r.category] || 0) + 1;
      if (r.priority) byPriority[r.priority] = (byPriority[r.priority] || 0) + 1;
    });

    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const count = reports.filter((r) => r.created_at?.startsWith(dateStr)).length;
      last7Days.push({ date: dateStr, count });
    }

    const recent = [...reports]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5);

    return { total, pending, assigned, inProgress, resolved, byCategory, byPriority, last7Days, recent };
  }, [reports]);
}

export async function createReport(reportData) {
  const res = await fetch("/api/reports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reportData),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to create report");
  }

  return res.json();
}

export async function updateReportStatus(reportId, status) {
  const res = await fetch(`/api/reports?id=${reportId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });

  if (!res.ok) throw new Error("Failed to update report");
  return res.json();
}
