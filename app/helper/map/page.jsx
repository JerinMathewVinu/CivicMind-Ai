"use client";

import dynamic from "next/dynamic";
import { useAuth } from "@/context/AuthContext";
import { useReports } from "@/hooks/useReports";
import { Loader2 } from "lucide-react";

// Load leaflet map dynamically with SSR disabled
const ReportMap = dynamic(() => import("@/components/maps/ReportMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center" style={{ background: "hsl(220, 25%, 8%)" }}>
      <Loader2 className="w-8 h-8 animate-spin" style={{ color: "hsl(200, 65%, 55%)" }} />
    </div>
  ),
});

export default function CitizenMap() {
  const { user } = useAuth();
  const { reports, loading } = useReports(); // Fetches all nearby issues across the city

  return (
    <div className="relative flex flex-col h-screen overflow-hidden" style={{ background: "hsl(220, 25%, 8%)" }}>
      {/* Header overlay */}
      <div className="absolute top-4 left-4 right-4 z-[999] p-4 rounded-2xl glass-card border" style={{ borderColor: "hsla(220,30%,50%,0.12)" }}>
        <h1 className="text-md font-bold" style={{ fontFamily: "Outfit, sans-serif", color: "hsl(210,20%,92%)" }}>
          Local Issue Feed
        </h1>
        <p className="text-xs mt-0.5" style={{ color: "hsl(220,15%,55%)" }}>
          Geotagged view of community issues in your municipal zone
        </p>
      </div>

      {/* Map view */}
      <div className="flex-1 w-full h-full relative z-10">
        {loading ? (
          <div className="flex h-full w-full items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin" style={{ color: "hsl(200, 65%, 55%)" }} />
          </div>
        ) : (
          <ReportMap reports={reports} />
        )}
      </div>
    </div>
  );
}
