const { CompletedWorkout, UserPack, SubPack, Routine } = require("../models");

// Resumen de progreso del usuario: total de rutinas completadas, racha de semanas
// y actividad diaria desde el primer entrenamiento registrado hasta hoy (para el heatmap).
// El calculo de semanas es el mismo (criterio identico) que el que antes hacia el
// frontend en HistoryPage (computeWeekStreak); vive aqui para que cualquier
// pantalla o servicio lo pueda reutilizar.
async function getUserProgressSummary(userId) {
  const workouts = await CompletedWorkout.findAll({
    where: { userId },
    attributes: ["completedAt"],
  });
  return {
    totalCompleted: workouts.length,
    weekStreak: computeWeekStreak(workouts.map((w) => w.completedAt)),
    dailyActivity: buildDailyActivity(workouts.map((w) => w.completedAt)),
  };
}

// Siguiente rutina sugerida ("Segui donde dejaste"): primera rutina de los packs
// activos del usuario, en orden, que todavia no tiene un CompletedWorkout.
async function getNextSuggestedRoutine(userId) {
  const [userPacks, completed] = await Promise.all([
    UserPack.findAll({
      where: { userId, active: true },
      include: [
        {
          model: SubPack,
          as: "subPack",
          include: [{ model: Routine, as: "routines", order: [["order", "ASC"]] }],
        },
      ],
      order: [["activatedAt", "DESC"]],
    }),
    CompletedWorkout.findAll({ where: { userId }, attributes: ["routineId"] }),
  ]);

  const done = new Set(completed.map((c) => c.routineId));
  for (const userPack of userPacks) {
    for (const routine of userPack.subPack?.routines || []) {
      if (routine.isActive === false) continue;
      if (!done.has(routine.id)) return routine;
    }
  }
  return null;
}

// Racha real: semanas consecutivas (lunes a domingo) con al menos un entreno.
// Si la semana actual todavia no tiene actividad, no se corta la racha: se cuenta
// desde la semana anterior hacia atras.
function startOfWeekMonday(date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  const daysSinceMonday = (result.getDay() + 6) % 7;
  result.setDate(result.getDate() - daysSinceMonday);
  return result;
}

function computeWeekStreak(dates) {
  if (dates.length === 0) return 0;
  const weeks = new Set(dates.map((d) => startOfWeekMonday(new Date(d)).getTime()));

  let cursor = startOfWeekMonday(new Date());
  if (!weeks.has(cursor.getTime())) {
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() - 7);
  }

  let streak = 0;
  while (weeks.has(cursor.getTime())) {
    streak += 1;
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}

// Actividad diaria desde el primer entrenamiento registrado hasta hoy:
// un item { date, trained } por día, para el heatmap visual.
function buildDailyActivity(completedDates) {
  if (completedDates.length === 0) return [];

  const trainedDays = new Set(completedDates.map((d) => toLocalDateKey(new Date(d))));
  const firstTrainedKey = [...trainedDays].sort()[0]; // YYYY-MM-DD, ordena cronológicamente

  const cursor = new Date(`${firstTrainedKey}T12:00:00`);
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const days = [];
  while (cursor <= today) {
    const key = toLocalDateKey(cursor);
    days.push({ date: key, trained: trainedDays.has(key) });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

function toLocalDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

module.exports = { getUserProgressSummary, getNextSuggestedRoutine };
