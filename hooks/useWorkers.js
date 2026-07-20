"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

export function useWorkers() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchWorkers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/workers");
      if (!res.ok) throw new Error("Failed to fetch workers");
      const data = await res.json();
      setWorkers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWorkers();
  }, [fetchWorkers]);

  // Realtime SSE subscription
  useEffect(() => {
    const eventSource = new EventSource("/api/realtime");

    eventSource.onmessage = (event) => {
      try {
        console.log("Realtime worker change event received, refetching workers...");
        fetchWorkers();
      } catch (err) {
        console.error("Error parsing realtime worker message:", err);
      }
    };

    eventSource.onerror = (err) => {
      console.warn("EventSource connection lost, closing stream:", err);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [fetchWorkers]);

  return { workers, loading, error, refetch: fetchWorkers };
}

export async function createWorker(workerData) {
  const res = await fetch("/api/create-worker", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(workerData),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to create worker");
  }

  return res.json();
}

export async function toggleWorkerAvailability(workerId, isAvailable) {
  const res = await fetch(`/api/workers?id=${workerId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ is_available: isAvailable }),
  });

  if (!res.ok) throw new Error("Failed to update availability");
  return res.json();
}

export async function deleteWorker(workerId) {
  const res = await fetch(`/api/workers?id=${workerId}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error || "Failed to delete worker");
  }
  return res.json();
}
