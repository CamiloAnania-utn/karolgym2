const { Walk } = require("../models");
const { sanitizeRouteGeoJson, routeDistanceKm } = require("../utils/geo");

const ACTIVE_STATUSES = ["en_curso", "pausada"];
const VALID_STATUSES = [...ACTIVE_STATUSES, "finalizada"];

function secondsBetween(from, to) {
  return Math.max(0, Math.floor((to.getTime() - new Date(from).getTime()) / 1000));
}

function currentMovingSeconds(walk, now) {
  if (!walk.startedAt) return Number(walk.durationSeconds) || 0;
  const total = secondsBetween(walk.startedAt, now);
  return Math.max(0, total - (Number(walk.pausedDurationSeconds) || 0));
}

function estimatedSteps(distanceKm) {
  return Math.max(0, Math.round(Number(distanceKm || 0) / 0.0007));
}

exports.start = async (req, res) => {
  const existing = await Walk.findOne({
    where: { userId: req.user.id, status: ACTIVE_STATUSES },
    order: [["startedAt", "DESC"]],
  });
  if (existing) return res.json({ walk: existing, recovered: true });

  const walk = await Walk.create({
    userId: req.user.id,
    status: "en_curso",
    trackingEnabled: req.body.trackingEnabled === true,
  });
  return res.status(201).json({ walk, recovered: false });
};

exports.update = async (req, res) => {
  const { steps, distanceKm, durationSeconds, routeGeoJson, status, trackingEnabled } = req.body;
  const walk = await Walk.findOne({ where: { id: req.params.id, userId: req.user.id } });
  if (!walk) return res.status(404).json({ error: "No encontrada" });
  if (status && !VALID_STATUSES.includes(status)) return res.status(400).json({ error: "Estado inválido" });
  if (walk.status === "finalizada") {
    if (status === "finalizada" || !status) return res.json({ walk });
    return res.status(409).json({ error: "La caminata ya está finalizada" });
  }

  const now = new Date();
  if (trackingEnabled !== undefined) walk.trackingEnabled = trackingEnabled === true;
  if (steps !== undefined && Number.isFinite(Number(steps))) walk.steps = Math.max(0, Math.round(Number(steps)));
  if (distanceKm !== undefined && Number.isFinite(Number(distanceKm))) {
    walk.distanceKm = Math.max(0, Number(distanceKm));
  }
  // Compatibilidad con clientes anteriores; las transiciones nuevas calculan el tiempo en el servidor.
  if (durationSeconds !== undefined && Number.isFinite(Number(durationSeconds))) {
    walk.durationSeconds = Math.max(0, Math.round(Number(durationSeconds)));
  }
  if (routeGeoJson !== undefined) {
    const sanitized = sanitizeRouteGeoJson(routeGeoJson);
    if (!sanitized) return res.status(400).json({ error: "Recorrido inválido" });
    walk.routeGeoJson = sanitized;
    if (sanitized.coordinates.length > 1) {
      walk.distanceKm = routeDistanceKm(sanitized);
      walk.steps = estimatedSteps(walk.distanceKm);
    }
  }

  if (status === "pausada" && walk.status === "en_curso") {
    walk.durationSeconds = currentMovingSeconds(walk, now);
    walk.pausedAt = now;
    walk.status = "pausada";
  } else if (status === "en_curso" && walk.status === "pausada") {
    if (walk.pausedAt) {
      walk.pausedDurationSeconds = (Number(walk.pausedDurationSeconds) || 0) + secondsBetween(walk.pausedAt, now);
    }
    walk.pausedAt = null;
    walk.status = "en_curso";
  } else if (status === "finalizada") {
    if (walk.status === "en_curso") walk.durationSeconds = currentMovingSeconds(walk, now);
    if (walk.status === "pausada" && walk.pausedAt) {
      walk.pausedDurationSeconds = (Number(walk.pausedDurationSeconds) || 0) + secondsBetween(walk.pausedAt, now);
    }
    walk.pausedAt = null;
    walk.endedAt = now;
    walk.status = "finalizada";
    if (walk.routeGeoJson?.coordinates?.length > 1) {
      walk.distanceKm = routeDistanceKm(walk.routeGeoJson);
      walk.steps = estimatedSteps(walk.distanceKm);
    } else if (steps === undefined) {
      walk.steps = estimatedSteps(walk.distanceKm);
    }
  } else if (status) {
    walk.status = status;
  }

  await walk.save();
  return res.json({ walk });
};

exports.myWalks = async (req, res) => {
  const [walks, activeWalk] = await Promise.all([
    Walk.findAll({
      where: { userId: req.user.id, status: "finalizada" },
      order: [["startedAt", "DESC"]],
    }),
    Walk.findOne({
      where: { userId: req.user.id, status: ACTIVE_STATUSES },
      order: [["startedAt", "DESC"]],
    }),
  ]);
  res.json({ walks, activeWalk });
};
