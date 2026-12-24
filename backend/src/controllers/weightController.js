const { Op } = require("sequelize");
const { sequelize, Routine, RoutineWeightLog, UserPack, SubPack, CompletedWorkout } = require("../models");

function weekStart(date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
}

async function getAccessibleRoutine(routineId, userId) {
  const routine = await Routine.findByPk(routineId, {
    include: [{ model: SubPack, as: "subPack" }],
  });
  if (!routine) return { error: [404, "Rutina no encontrada"] };
  if (routine.isActive === false) return { error: [404, "Rutina no disponible"] };
  const activation = await UserPack.findOne({ where: { userId, subPackId: routine.subPackId, active: true } });
  if (!activation) {
    const isPublicPreview = routine.order === 1 && routine.subPack?.isPublished === true;
    if (!isPublicPreview) return { error: [403, "No tenés acceso a esta rutina"] };
  }
  return { routine };
}

exports.listRoutineWeights = async (req, res) => {
  const { routine, error } = await getAccessibleRoutine(req.params.routineId, req.user.id);
  if (error) return res.status(error[0]).json({ error: error[1] });

  const currentStart = weekStart(new Date());
  const previousStart = new Date(currentStart);
  previousStart.setDate(previousStart.getDate() - 7);
  const whereBase = { userId: req.user.id, routineId: routine.id };
  const [currentWeek, previousWeek] = await Promise.all([
    RoutineWeightLog.findAll({
      where: { ...whereBase, performedAt: { [Op.gte]: currentStart } },
      order: [["performedAt", "DESC"]],
    }),
    RoutineWeightLog.findAll({
      where: { ...whereBase, performedAt: { [Op.gte]: previousStart, [Op.lt]: currentStart } },
      order: [["performedAt", "DESC"]],
    }),
  ]);
  return res.json({
    currentWeek,
    previousWeek,
    weekRanges: {
      current: { start: currentStart, end: null },
      previous: { start: previousStart, end: currentStart },
    },
  });
};

exports.createRoutineWeight = async (req, res) => {
  const { routine, error } = await getAccessibleRoutine(req.params.routineId, req.user.id);
  if (error) return res.status(error[0]).json({ error: error[1] });

  const exerciseName = String(req.body.exerciseName || "").trim();
  const weightKg = Number(req.body.weightKg);
  const repetitions = req.body.repetitions === "" || req.body.repetitions === undefined || req.body.repetitions === null
    ? null
    : Number(req.body.repetitions);
  const performedAt = req.body.performedAt ? new Date(req.body.performedAt) : new Date();

  if (!exerciseName || exerciseName.length > 120) return res.status(400).json({ error: "Ingresá un ejercicio válido" });
  if (!Number.isFinite(weightKg) || weightKg < 0 || weightKg > 500) return res.status(400).json({ error: "Ingresá un peso válido" });
  if (repetitions !== null && (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 1000)) {
    return res.status(400).json({ error: "Las repeticiones deben ser un número entero positivo" });
  }
  if (Number.isNaN(performedAt.getTime()) || performedAt.getTime() > Date.now() + 300000) {
    return res.status(400).json({ error: "La fecha del registro no es válida" });
  }

  // Numero de serie automatico para los registros manuales (antes quedaba null).
  const dayStart = new Date(performedAt);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);
  const sameDayCount = await RoutineWeightLog.count({
    where: {
      userId: req.user.id,
      routineId: routine.id,
      exerciseName,
      performedAt: { [Op.gte]: dayStart, [Op.lt]: dayEnd },
    },
  });

  const weightLog = await RoutineWeightLog.create({
    userId: req.user.id,
    routineId: routine.id,
    exerciseName,
    weightKg,
    repetitions,
    setNumber: sameDayCount + 1,
    performedAt,
  });
  return res.status(201).json({ weightLog });
};

exports.finishWorkout = async (req, res) => {
  const { routine, error } = await getAccessibleRoutine(req.params.routineId, req.user.id);
  if (error) return res.status(error[0]).json({ error: error[1] });
  if (!Array.isArray(req.body.sets) || req.body.sets.length === 0 || req.body.sets.length > 300) {
    return res.status(400).json({ error: "Completá al menos una serie válida" });
  }

  const normalizedSets = [];
  for (const [index, set] of (req.body.sets || []).entries()) {
    const exerciseName = String(set?.exerciseName || "").trim();
    const position = index + 1;
    if (!exerciseName || exerciseName.length > 120) {
      return res.status(400).json({ error: `La serie ${position} necesita un nombre de ejercicio válido (hasta 120 caracteres).` });
    }
    const weightKg = Number(set.weightKg);
    if (!Number.isFinite(weightKg) || weightKg < 0 || weightKg > 500) {
      return res.status(400).json({ error: `La serie ${position} de ${exerciseName} tiene un peso inválido: tiene que estar entre 0 y 500 kg.` });
    }
    const repetitions = Number(set.repetitions);
    if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 1000) {
      return res.status(400).json({ error: `La serie ${position} de ${exerciseName} tiene repeticiones inválidas: tienen que ser un número entero entre 1 y 1000.` });
    }
    const setNumber = Number(set.setNumber);
    if (!Number.isInteger(setNumber) || setNumber < 1 || setNumber > 100) {
      return res.status(400).json({ error: `La serie ${position} de ${exerciseName} tiene un número de serie inválido.` });
    }
    normalizedSets.push({ exerciseName, weightKg, repetitions, setNumber });
  }

  const durationSeconds = req.body.durationSeconds === undefined || req.body.durationSeconds === null || req.body.durationSeconds === ""
    ? null
    : Number(req.body.durationSeconds);
  if (durationSeconds !== null && (!Number.isInteger(durationSeconds) || durationSeconds < 0 || durationSeconds > 86400)) {
    return res.status(400).json({ error: "La duración del entrenamiento no es válida" });
  }
  if (req.body.comment !== undefined && req.body.comment !== null && typeof req.body.comment !== "string") {
    return res.status(400).json({ error: "El comentario no es válido" });
  }
  const comment = typeof req.body.comment === "string" ? req.body.comment.trim() : "";
  if (comment.length > 1000) {
    return res.status(400).json({ error: "El comentario no puede superar los 1000 caracteres" });
  }

  const volumeKg = Math.round(normalizedSets.reduce((sum, set) => sum + set.weightKg * set.repetitions, 0) * 100) / 100;

  const result = await sequelize.transaction(async (transaction) => {
    const performedAt = new Date();
    const weightLogs = await RoutineWeightLog.bulkCreate(
      normalizedSets.map((set) => ({ ...set, userId: req.user.id, routineId: routine.id, performedAt })),
      { transaction }
    );
    const completed = await CompletedWorkout.create({
      userId: req.user.id,
      routineId: routine.id,
      completedAt: performedAt,
      durationSeconds,
      comment: comment || null,
    }, { transaction });
    return { weightLogs, completed, volumeKg };
  });
  return res.status(201).json(result);
};

exports.deleteRoutineWeight = async (req, res) => {
  const deleted = await RoutineWeightLog.destroy({ where: { id: req.params.id, userId: req.user.id } });
  if (!deleted) return res.status(404).json({ error: "Registro no encontrado" });
  return res.status(204).send();
};
