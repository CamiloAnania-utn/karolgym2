import { useEffect } from "react";
import { CircleMarker, MapContainer, Polyline, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const TILE_URL = import.meta.env.VITE_MAP_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

function RouteViewport({ points }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 16);
      return;
    }
    map.fitBounds(points.map((point) => [point.lat, point.lng]), { padding: [28, 28], maxZoom: 17 });
  }, [map, points]);
  return null;
}

export default function WalkMap({ points, className = "h-[280px]" }) {
  if (!points.length) {
    return (
      <div className={`flex items-center justify-center rounded-[24px] bg-ink-raised px-6 text-center text-sm text-cream-muted ${className}`}>
        El mapa aparecerá cuando el GPS encuentre tu ubicación.
      </div>
    );
  }

  const positions = points.map((point) => [point.lat, point.lng]);
  const first = positions[0];
  const last = positions[positions.length - 1];

  return (
    <div className={`walk-map overflow-hidden rounded-[24px] border border-ink-line bg-ink-raised ${className}`} aria-label="Mapa del recorrido">
      <MapContainer center={first} zoom={16} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url={TILE_URL}
        />
        <RouteViewport points={points} />
        {positions.length > 1 && <Polyline positions={positions} pathOptions={{ color: "#F15A29", weight: 5, opacity: 0.9 }} />}
        <CircleMarker center={first} radius={7} pathOptions={{ color: "#FFFFFF", weight: 3, fillColor: "#527A52", fillOpacity: 1 }} />
        {positions.length > 1 && <CircleMarker center={last} radius={7} pathOptions={{ color: "#FFFFFF", weight: 3, fillColor: "#F15A29", fillOpacity: 1 }} />}
      </MapContainer>
    </div>
  );
}
