const MAX_ROUTE_POINTS = 1000;

function isValidCoordinate(coordinate) {
  return Array.isArray(coordinate)
    && coordinate.length >= 2
    && Number.isFinite(Number(coordinate[0]))
    && Number.isFinite(Number(coordinate[1]))
    && Math.abs(Number(coordinate[0])) <= 180
    && Math.abs(Number(coordinate[1])) <= 90;
}

function sanitizeRouteGeoJson(value) {
  if (!value || value.type !== "LineString" || !Array.isArray(value.coordinates)) return null;
  const coordinates = value.coordinates
    .filter(isValidCoordinate)
    .slice(0, MAX_ROUTE_POINTS)
    .map((coordinate) => [Number(coordinate[0]), Number(coordinate[1])]);
  const timestamps = Array.isArray(value.timestamps)
    ? value.timestamps.slice(0, coordinates.length).map((item) => Number(item) || null)
    : [];
  const accuracies = Array.isArray(value.accuracies)
    ? value.accuracies.slice(0, coordinates.length).map((item) => Number(item) || null)
    : [];
  return { type: "LineString", coordinates, timestamps, accuracies };
}

function haversineMeters(from, to) {
  const earthRadius = 6371000;
  const toRadians = (value) => (value * Math.PI) / 180;
  const lat1 = toRadians(from[1]);
  const lat2 = toRadians(to[1]);
  const deltaLat = toRadians(to[1] - from[1]);
  const deltaLng = toRadians(to[0] - from[0]);
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function routeDistanceKm(routeGeoJson) {
  const coordinates = routeGeoJson?.coordinates || [];
  let meters = 0;
  for (let index = 1; index < coordinates.length; index += 1) {
    meters += haversineMeters(coordinates[index - 1], coordinates[index]);
  }
  return Math.round((meters / 1000) * 100) / 100;
}

module.exports = { sanitizeRouteGeoJson, routeDistanceKm, haversineMeters };
