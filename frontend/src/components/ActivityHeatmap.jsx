// Gráfico de actividad diaria desde el primer entrenamiento registrado hasta hoy.
// Verde = día con entrenamiento, rojo = día sin entrenamiento.
// Hoy sin entrenar queda neutro (el día todavía no terminó) y los días
// posteriores a hoy no se pintan.
import { useEffect, useRef } from "react";

const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
// Las filas van de lunes (0) a domingo (6).
const WEEKDAY_LABELS = ["Lun", "", "Mié", "", "Vie", "", "Dom"];

function parseDateKey(key) {
  return new Date(`${key}T12:00:00`);
}

function toDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function startOfWeekMonday(date) {
  const result = new Date(date);
  result.setHours(12, 0, 0, 0);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
}

function formatLongDate(key) {
  return parseDateKey(key).toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

export default function ActivityHeatmap({ dailyActivity }) {
  const scrollRef = useRef(null);
  const hasActivity = Boolean(dailyActivity?.length);

  // Si el recorrido es largo, mostramos siempre las semanas más recientes
  // (el scroll arranca pegado a la derecha, donde está hoy).
  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollLeft = node.scrollWidth;
  }, [dailyActivity]);

  if (!hasActivity) {
    return (
      <section className="card mb-8 p-6 sm:p-8" aria-label="Actividad desde el primer entrenamiento">
        <h2 className="font-display text-xl font-extrabold leading-none">Tu recorrido</h2>
        <p className="mt-2 text-sm text-cream-muted">
          Cuando completes tu primer entrenamiento, acá empieza tu gráfico día por día.
        </p>
      </section>
    );
  }

  const byDate = new Map(dailyActivity.map((day) => [day.date, day]));
  const firstDate = parseDateKey(dailyActivity[0].date);
  const lastDate = parseDateKey(dailyActivity[dailyActivity.length - 1].date);
  const todayKey = toDateKey(lastDate);

  // Armamos columnas semanales completas (lunes a domingo) para que todas
  // las filas queden alineadas aunque el rango no empiece en lunes.
  const weeks = [];
  let cursor = startOfWeekMonday(firstDate);
  while (cursor <= lastDate) {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = addDays(cursor, i);
      const key = toDateKey(date);
      days.push({ key, date, activity: byDate.get(key) || null });
    }
    weeks.push(days);
    cursor = addDays(cursor, 7);
  }

  // Etiqueta de mes: la columna que contiene el día 1; la primera columna
  // siempre lleva la etiqueta del mes donde arranca. Incluimos el año en la
  // primera etiqueta y en cada enero.
  let previousMonth = -1;
  const labeledWeeks = weeks.map((days, index) => {
    const firstOfMonth = days.find((day) => day.date.getDate() === 1);
    const labelDate = firstOfMonth?.date || (index === 0 ? days[0].date : null);
    const month = labelDate ? labelDate.getMonth() : -1;
    const showLabel = month !== -1 && month !== previousMonth;
    if (showLabel) previousMonth = month;
    const label = showLabel
      ? `${MONTHS_SHORT[month]}${index === 0 || month === 0 ? ` ${labelDate.getFullYear()}` : ""}`
      : "";
    return { days, label };
  });

  const trainedCount = dailyActivity.filter((day) => day.trained).length;
  const todayTrained = Boolean(byDate.get(todayKey)?.trained);
  const startLabel = firstDate.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });
  const todayLabel = lastDate.toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" });

  return (
    <section className="card mb-8 p-5 sm:p-6" aria-label="Actividad desde tu primer entrenamiento">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-display text-xl font-extrabold leading-none">Tu recorrido</h2>
        <p className="text-xs font-semibold text-cream-muted">
          <span className="text-moss">{trainedCount}</span> {trainedCount === 1 ? "día entrenado" : "días entrenados"}
        </p>
      </div>
      <p className="mb-4 text-[11px] font-semibold text-cream-muted/80">
        Desde tu primer entrenamiento · {startLabel} → {todayLabel}
      </p>

      <div ref={scrollRef} className="no-scrollbar -mx-1 overflow-x-auto px-1 pb-1">
        <div className="inline-flex gap-2">
          <div className="flex shrink-0 flex-col gap-1" aria-hidden="true">
            <span className="h-4" />
            {WEEKDAY_LABELS.map((label, index) => (
              <span key={index} className="flex h-3.5 w-7 items-center text-[9px] font-bold uppercase tracking-wide text-cream-muted/80 sm:h-4">
                {label}
              </span>
            ))}
          </div>

          <div className="flex gap-1">
            {labeledWeeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-1">
                <span className="h-4 text-[9px] font-bold uppercase tracking-wide text-cream-muted/80" aria-hidden="true">
                  {week.label}
                </span>
                {week.days.map(({ key, date, activity }) => {
                  const isFuture = date > lastDate;
                  const isToday = key === todayKey;
                  const isBeforeRange = date < firstDate;
                  const isTrained = Boolean(activity?.trained);

                  if (isFuture || isBeforeRange) {
                    return <span key={key} className="h-3.5 w-3.5 rounded-[5px] sm:h-4 sm:w-4" aria-hidden="true" />;
                  }

                  const stateLabel = isTrained
                    ? "entrenamiento hecho"
                    : isToday
                      ? "hoy, todavía sin entrenamiento"
                      : "sin entrenamiento";
                  const colorClass = isTrained
                    ? "bg-moss"
                    : isToday
                      ? "border border-ink-line bg-ink-surface"
                      : "bg-[#D9604F]";

                  return (
                    <span
                      key={key}
                      title={`${formatLongDate(key)}: ${stateLabel}`}
                      aria-label={`${formatLongDate(key)}: ${stateLabel}`}
                      role="img"
                      className={`block h-3.5 w-3.5 rounded-[5px] transition-transform duration-150 hover:scale-110 sm:h-4 sm:w-4 ${colorClass}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-ink-line pt-3 text-[11px] font-semibold text-cream-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[4px] bg-moss" aria-hidden="true" /> Entrenamiento hecho
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-[4px] bg-[#D9604F]" aria-hidden="true" /> Sin entrenamiento
        </span>
        {!todayTrained && (
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[4px] border border-ink-line bg-ink-surface" aria-hidden="true" /> Hoy
          </span>
        )}
      </div>
    </section>
  );
}
