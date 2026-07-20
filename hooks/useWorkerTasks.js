"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

export function useWorkerTasks(workerId) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTasks = useCallback(async () => {
    if (!workerId) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/tasks?worker_id=${workerId}`);
      if (!res.ok) throw new Error("Failed to fetch tasks");
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [workerId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Realtime SSE subscription
  useEffect(() => {
    if (!workerId) return;

    const eventSource = new EventSource("/api/realtime");

    eventSource.onmessage = (event) => {
      try {
        console.log("Realtime task change event received, refetching tasks...");
        fetchTasks();
      } catch (err) {
        console.error("Error parsing realtime task message:", err);
      }
    };

    eventSource.onerror = (err) => {
      console.warn("EventSource connection lost, closing stream:", err);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [workerId, fetchTasks]);

  return { tasks, loading, error, refetch: fetchTasks };
}

export async function updateTaskStatus(taskId, status, extras = {}) {
  const res = await fetch(`/api/tasks?id=${taskId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, ...extras }),
  });

  if (!res.ok) throw new Error("Failed to update task");
  return res.json();
}
