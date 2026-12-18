const MAX_UPLOAD_POINTS = 800;

export function haversineMeters(from, to) {
  const earthRadius = 6371000;
  const toRadians = (value) => (value * Math.PI) / 180;
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);
  const deltaLat = toRadians(to.lat - from.lat);
  const deltaLng = toRadians(to.lng - from.lng);
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function routeDistanceKm(points) {
  let meters = 0;
  for (let index = 1; index < points.length; index += 1) {
    meters += haversineMeters(points[index - 1], points[index]);
  }
  return meters / 1000;
}

export function pointsFromGeoJson(routeGeoJson) {
  if (!routeGeoJson?.coordinates) return [];
  return routeGeoJson.coordinates.map((coordinate, index) => ({
    lng: Number(coordinate[0]),
    lat: Number(coordinate[1]),
    timestamp: Number(routeGeoJson.timestamps?.[index]) || null,
    accuracy: Number(routeGeoJson.accuracies?.[index]) || null,
  }));
}

export function toRouteGeoJson(points) {
  if (!points.length) return { type: "LineString", coordinates: [], timestamps: [], accuracies: [] };
  const stride = Math.max(1, Math.ceil(points.length / MAX_UPLOAD_POINTS));
  const sampled = points.filter((_, index) => index % stride === 0 || index === points.length - 1);
  return {
    type: "LineString",
    coordinates: sampled.map((point) => [point.lng, point.lat]),
    timestamps: sampled.map((point) => point.timestamp),
    accuracies: sampled.map((point) => point.accuracy),
  };
}

export function getWalkTimes(walk, now = Date.now()) {
  if (!walk) return { moving: 0, paused: 0, total: 0 };
  const storedMoving = Math.max(0, Number(walk.durationSeconds) || 0);
  const storedPaused = Math.max(0, Number(walk.pausedDurationSeconds) || 0);
  if (walk.status === "finalizada" || !walk.startedAt) {
    return { moving: storedMoving, paused: storedPaused, total: storedMoving + storedPaused };
  }

  const total = Math.max(0, Math.floor((now - new Date(walk.startedAt).getTime()) / 1000));
  const currentPause = walk.status === "pausada" && walk.pausedAt
    ? Math.max(0, Math.floor((now - new Date(walk.pausedAt).getTime()) / 1000))
    : 0;
  const paused = Math.min(total, storedPaused + currentPause);
  const moving = Math.max(0, total - paused);
  return { moving, paused, total };
}
