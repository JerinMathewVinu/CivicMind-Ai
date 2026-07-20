"use client";

import dynamic from "next/dynamic";
import { useAuth } from "@/context/AuthContext";
import { useWorkerTasks } from "@/hooks/useWorkerTasks";
import useGeolocation from "@/hooks/useGeolocation";
import { capitalize } from "@/lib/utils";
import { DEFAULT_CENTER, DEFAULT_ZOOM } from "@/lib/constants";
import { AppLayout } from "@/components/ui/DesignSystem";

const MapContent = dynamic(() => import("./MapContent"), { ssr: false });

export default function WorkerMapView() {
  const { user } = useAuth();
  const { tasks } = useWorkerTasks(user?.id);
  const { position } = useGeolocation();

  const center = position ? [position.lat, position.lng] : DEFAULT_CENTER;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-amber-500 font-mono">Field Routing</p>
        <h1 className="mt-1 text-3xl font-extrabold text-white tracking-tight">Map View</h1>
        <p className="text-xs text-gray-500 mt-1">Route overview of active assignments and live location tags.</p>
      </div>

      <div className="flex flex-wrap gap-4 rounded-2xl border border-white/5 bg-[#0d0d0d] px-4 py-3">
        {[
          { status: "assigned", color: "#3b82f6" },
          { status: "in_progress", color: "#f59e0b" },
          { status: "completed", color: "#22c55e" },
          { status: "escalated", color: "#ef4444" },
        ].map(({ status, color }) => (
          <div key={status} className="flex items-center gap-1.5 text-xs text-gray-300">
            <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
            {capitalize(status?.replace("_", " "))}
          </div>
        ))}
        <div className="flex items-center gap-1.5 text-xs text-gray-300">
          <div className="h-2.5 w-2.5 rounded-full bg-blue-500 ring-2 ring-blue-500/25" />
          You
        </div>
      </div>

      <div className="h-[calc(100vh-270px)] rounded-2xl border border-white/5 overflow-hidden shadow-2xl">
        <MapContent center={center} zoom={DEFAULT_ZOOM} tasks={tasks} position={position} />
      </div>
    </div>
  );
}
