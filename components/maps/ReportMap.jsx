"use client";

import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import { capitalize } from "@/lib/utils";
import { STATUS_COLORS, DEFAULT_CENTER, DEFAULT_ZOOM } from "@/lib/constants";
import "leaflet/dist/leaflet.css";

const STATUS_HEX = {
  pending:     "#f59e0b", // yellow-gold
  analyzing:   "#a855f7", // purple
  assigned:    "#3b82f6", // blue
  in_progress: "#0ea5e9", // sky blue
  resolved:    "#10b981", // emerald
  duplicate:   "#64748b", // slate
  escalated:   "#ef4444", // red
};

export default function ReportMap({ reports }) {
  const validReports = (reports || []).filter((r) => r.lat && r.lng);

  // If reports are available, center map near the first report location
  const center = validReports.length > 0 
    ? [validReports[0].lat, validReports[0].lng]
    : DEFAULT_CENTER;

  return (
    <div className="h-full w-full relative z-0">
      <MapContainer center={center} zoom={DEFAULT_ZOOM} className="h-full w-full">
        {/* CartoDB Dark Matter tile layer for premium dark aesthetics */}
        <TileLayer
          attribution='&copy; <a href="https://carto.com/attributions">CARTO</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        {validReports.map((report) => (
          <CircleMarker
            key={report.id}
            center={[report.lat, report.lng]}
            radius={8}
            pathOptions={{
              color: STATUS_HEX[report.status] || "#6b7280",
              fillColor: STATUS_HEX[report.status] || "#6b7280",
              fillOpacity: 0.8,
              weight: 2,
            }}
          >
            <Popup className="dark-popup">
              <div className="p-1 space-y-1">
                <p className="font-semibold text-sm text-white">{report.title}</p>
                {report.description && (
                  <p className="text-xs text-gray-400 line-clamp-2">{report.description}</p>
                )}
                <div className="flex items-center gap-2 mt-2 pt-1 border-t border-gray-800">
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full text-white bg-gray-800">
                    {capitalize(report.category || "issue")}
                  </span>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full capitalize"
                    style={{
                      background: `${STATUS_HEX[report.status]}20`,
                      color: STATUS_HEX[report.status],
                      border: `1px solid ${STATUS_HEX[report.status]}40`,
                    }}
                  >
                    {report.status?.replace("_", " ")}
                  </span>
                </div>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      {/* Global override style to make Leaflet popup blend with dark theme */}
      <style dangerouslySetInnerHTML={{ __html: `
        .leaflet-popup-content-wrapper {
          background: hsl(220, 25%, 10%) !important;
          color: hsl(210, 20%, 90%) !important;
          border: 1px solid hsla(220, 30%, 50%, 0.15) !important;
          border-radius: 12px !important;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5) !important;
        }
        .leaflet-popup-tip {
          background: hsl(220, 25%, 10%) !important;
          border: 1px solid hsla(220, 30%, 50%, 0.15) !important;
        }
        .leaflet-container a.leaflet-popup-close-button {
          color: hsl(220, 15%, 55%) !important;
          padding: 8px 10px 0 0 !important;
        }
      `}} />
    </div>
  );
}
