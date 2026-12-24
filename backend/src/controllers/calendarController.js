const { Op } = require("sequelize");
const { ScheduledRoutine, Routine, UserPack } = require("../models");

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value) {
  return typeof value === "string" && UUID.test(value);
}

function parseDateKey(value) {
  if (typeof value !== "string" || !DATE_KEY.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1900 || year > 2999) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) {
    return null;
  }
  return value;
}

function formatUtcDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function weekBounds(dateKey) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  const mondayOffset = (date.getUTCDay() + 6) % 7;
  const start = new Date(date);
  start.setUTCDate(start.getUTCDate() - mondayOffset);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return { start: formatUtcDate(start), end: formatUtcDate(end) };
}

function serializeEntry(entry) {
  return {
    id: entry.id,
    routineId: entry.routineId,
    scheduledDate: entry.scheduledDate,
  };
}

async function getAccessibleRoutine(routineId, userId) {
  if (!isUuid(routineId)) return { error: [404, "Rutina no disponible"] };
  const routine = await Routine.findByPk(routineId);
  if (!routine || routine.isActive === false) return { error: [404, "Rutina no disponible"] };
  const activation = await UserPack.findOne({
    where: { userId, subPackId: routine.subPackId, active: true },
  });
  if (!activation) return { error: [403, "No tenés acceso a esta rutina"] };
  return { routine };
}

// Devuelve solo las asignaciones de rutinas activas a las que la clienta todavia tiene acceso.
exports.listCalendar = async (req, res) => {
  const start = parseDateKey(req.query.start);
  const end = parseDateKey(req.query.end);
  if (!start || !end) return res.status(400).json({ error: "El rango de fechas no es válido" });
  if (start > end) return res.status(400).json({ error: "El rango de fechas no es válido" });
  const rangeDays = (Date.parse(`${end}T00:00:00.000Z`) - Date.parse(`${start}T00:00:00.000Z`)) / 86400000;
  if (rangeDays > 62) return res.status(400).json({ error: "El rango de fechas es demasiado largo" });

  const [rawEntries, activePacks] = await Promise.all([
    ScheduledRoutine.findAll({
      where: { userId: req.user.id, scheduledDate: { [Op.between]: [start, end] } },
      include: [{ model: Routine, as: "routine", where: { isActive: true }, required: true }],
      order: [["scheduledDate", "ASC"], ["createdAt", "ASC"]],
    }),
    UserPack.findAll({ where: { userId: req.user.id, active: true }, attributes: ["subPackId"] }),
  ]);

  const activeSubPackIds = new Set(activePacks.map((userPack) => userPack.subPackId));
  const entries = rawEntries
    .filter((entry) => entry.routine && activeSubPackIds.has(entry.routine.subPackId))
    .map(serializeEntry);

  return res.json({ entries });
};

// Asigna una rutina a un dia. Si ya estaba ubicada en esa misma semana, la mueve.
exports.scheduleRoutine = async (req, res) => {
  const { routineId, scheduledDate } = req.body || {};
  const date = parseDateKey(scheduledDate);
  if (!date) return res.status(400).json({ error: "Elegí un día válido" });
  if (!isUuid(routineId)) return res.status(400).json({ error: "Elegí una rutina válida" });

  const { routine, error } = await getAccessibleRoutine(routineId, req.user.id);
  if (error) return res.status(error[0]).json({ error: error[1] });

  const { start, end } = weekBounds(date);
  const existing = await ScheduledRoutine.findOne({
    where: {
      userId: req.user.id,
      routineId: routine.id,
      scheduledDate: { [Op.between]: [start, end] },
    },
    order: [["createdAt", "ASC"]],
  });

  if (existing) {
    if (existing.scheduledDate !== date) {
      existing.scheduledDate = date;
      await existing.save();
    }
    return res.json({ entry: serializeEntry(existing) });
  }

  const entry = await ScheduledRoutine.create({
    userId: req.user.id,
    routineId: routine.id,
    scheduledDate: date,
  });
  return res.status(201).json({ entry: serializeEntry(entry) });
};

exports.moveScheduledRoutine = async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(404).json({ error: "Rutina del calendario no encontrada" });
  const entry = await ScheduledRoutine.findOne({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!entry) return res.status(404).json({ error: "Rutina del calendario no encontrada" });

  const date = parseDateKey(req.body?.scheduledDate);
  if (!date) return res.status(400).json({ error: "Elegí un día válido" });

  const { error } = await getAccessibleRoutine(entry.routineId, req.user.id);
  if (error) return res.status(error[0]).json({ error: error[1] });

  const { start, end } = weekBounds(date);
  const conflict = await ScheduledRoutine.findOne({
    where: {
      userId: req.user.id,
      routineId: entry.routineId,
      id: { [Op.ne]: entry.id },
      scheduledDate: { [Op.between]: [start, end] },
    },
  });
  if (conflict) {
    return res.status(409).json({ error: "Esa rutina ya está asignada en esa semana." });
  }

  if (entry.scheduledDate !== date) {
    entry.scheduledDate = date;
    await entry.save();
  }
  return res.json({ entry: serializeEntry(entry) });
};

exports.unscheduleRoutine = async (req, res) => {
  if (!isUuid(req.params.id)) return res.status(404).json({ error: "Rutina del calendario no encontrada" });
  const deleted = await ScheduledRoutine.destroy({
    where: { id: req.params.id, userId: req.user.id },
  });
  if (!deleted) return res.status(404).json({ error: "Rutina del calendario no encontrada" });
  return res.status(204).send();
};
