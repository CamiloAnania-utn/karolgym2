const { CompletedWorkout, UserPack, SubPack, Routine } = require("../models");

// Resumen de progreso del usuario: total de rutinas completadas, racha de semanas
// y actividad diaria de las ultimas 12 semanas (para el heatmap).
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
      if (!done.has(routine.id)) return routine;
    }
  }
  return null;
}

function computeWeekStreak(dates) {
  if (dates.length === 0) return 0;
  const weeks = new Set(
    dates.map((d) => {
      const date = new Date(d);
      const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
      const week = Math.ceil(((date - firstDayOfYear) / 86400000 + firstDayOfYear.getDay() + 1) / 7);
      return `${date.getFullYear()}-${week}`;
    })
  );
  return weeks.size;
}

// Ultimos 84 dias (12 semanas) con { date, trained }, para el heatmap visual.
function buildDailyActivity(completedDates) {
  const trainedDays = new Set(completedDates.map((d) => toLocalDateKey(new Date(d))));
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 83; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d);
    days.push({ date: key, trained: trainedDays.has(key) });
  }
  return days;
}

function toLocalDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

module.exports = { getUserProgressSummary, getNextSuggestedRoutine };
