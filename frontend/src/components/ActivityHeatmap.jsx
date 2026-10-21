// Heatmap de actividad diaria estilo GitHub: cuadraditos de las ultimas 12 semanas
// (84 dias). Coral si entreno ese dia, oscuro/vacio si no.
export default function ActivityHeatmap({ dailyActivity }) {
  if (!dailyActivity?.length) return null;

  // Organizar en columnas semanales. dailyActivity viene en orden cronologico
  // (mas viejo primero); se alinea al dia de la semana real (0=dom ... 6=sab).
  const weeks = [];
  let currentWeek = [];
  const firstDayOfWeek = new Date(`${dailyActivity[0].date}T12:00:00`).getDay();
  for (let i = 0; i < firstDayOfWeek; i++) currentWeek.push(null);
  for (const day of dailyActivity) {
    currentWeek.push(day);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }
  if (currentWeek.length) weeks.push(currentWeek);

  return (
    <div className="card p-5 mb-8">
      <p className="text-sm text-cream-muted mb-3">Últimas 12 semanas</p>
      <div className="flex gap-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day, di) => (
              <div
                key={di}
                title={day?.date}
                className={`w-3 h-3 rounded-sm ${
                  day?.trained ? "bg-coral" : "bg-ink-surface border border-ink-line"
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
