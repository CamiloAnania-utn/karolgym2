const { CompletedWorkout } = require("../models");

// Resumen de progreso del usuario: total de rutinas completadas y racha de semanas.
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
  };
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

module.exports = { getUserProgressSummary };
