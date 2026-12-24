import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import Icon from "../../components/Icon";
import PageLoader from "../../components/PageLoader";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function getStartOfWeek(date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
}

function formatWeekLabel(start, end) {
  const startMonth = MONTHS[start.getMonth()];
  const endMonth = MONTHS[end.getMonth()];
  if (start.getFullYear() !== end.getFullYear()) {
    return `${start.getDate()} ${startMonth} ${start.getFullYear()} – ${end.getDate()} ${endMonth} ${end.getFullYear()}`;
  }
  if (start.getMonth() !== end.getMonth()) {
    return `${start.getDate()} ${startMonth} – ${end.getDate()} ${endMonth} ${start.getFullYear()}`;
  }
  return `${start.getDate()} – ${end.getDate()} ${startMonth} ${start.getFullYear()}`;
}

export default function CalendarPage() {
  const [activePacks, setActivePacks] = useState([]);
  const [packsLoading, setPacksLoading] = useState(true);
  const [packsError, setPacksError] = useState("");
  const [entries, setEntries] = useState([]);
  const [entriesLoading, setEntriesLoading] = useState(true);
  const [entriesError, setEntriesError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [weekStart, setWeekStart] = useState(() => getStartOfWeek(new Date()));
  const [selection, setSelection] = useState(null);
  const [drag, setDrag] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const dragRef = useRef(null);

  const today = new Date();
  const todayKey = formatDateKey(today);
  const startKey = formatDateKey(weekStart);
  const endKey = formatDateKey(addDays(weekStart, 6));
  const currentWeekStartKey = formatDateKey(getStartOfWeek(today));
  const isCurrentWeek = startKey === currentWeekStartKey;
  const weekDays = useMemo(
    () => WEEKDAYS.map((label, index) => {
      const date = addDays(weekStart, index);
      const dateKey = formatDateKey(date);
      return {
        date,
        dateKey,
        label,
        dayNumber: date.getDate(),
        isToday: dateKey === todayKey,
        isPast: dateKey < todayKey,
      };
    }),
    [weekStart, todayKey]
  );
  const weekLabel = formatWeekLabel(weekDays[0].date, weekDays[6].date);

  useEffect(() => {
    let cancelled = false;
    api.get("/cuenta/packs-activos")
      .then((res) => {
        if (!cancelled) setActivePacks(Array.isArray(res.data.activePacks) ? res.data.activePacks : []);
      })
      .catch((err) => {
        if (!cancelled) setPacksError(err.response?.data?.error || "No pudimos cargar tus packs.");
      })
      .finally(() => {
        if (!cancelled) setPacksLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setEntriesLoading(true);
    setEntries([]);
    setEntriesError("");
    api.get("/cuenta/calendario", { params: { start: startKey, end: endKey } })
      .then((res) => {
        if (!cancelled) setEntries(Array.isArray(res.data.entries) ? res.data.entries : []);
      })
      .catch((err) => {
        if (!cancelled) {
          setEntries([]);
          setEntriesError(err.response?.data?.error || "No pudimos cargar tu calendario.");
        }
      })
      .finally(() => {
        if (!cancelled) setEntriesLoading(false);
      });
    return () => { cancelled = true; };
  }, [startKey, endKey]);

  const routines = useMemo(() => {
    const result = [];
    const seen = new Set();
    for (const userPack of activePacks) {
      const subPack = userPack.subPack;
      const pack = subPack?.pack;
      for (const routine of subPack?.routines || []) {
        if (seen.has(routine.id)) continue;
        seen.add(routine.id);
        result.push({
          ...routine,
          packId: pack?.id || null,
          packName: pack?.name || "Entrenamiento",
          subPackId: subPack?.id || null,
          subPackName: subPack?.name || "",
        });
      }
    }
    return result;
  }, [activePacks]);

  const routineById = useMemo(() => new Map(routines.map((routine) => [routine.id, routine])), [routines]);

  const visibleEntries = useMemo(
    () => entries.filter(
      (entry) => routineById.has(entry.routineId)
        && entry.scheduledDate >= startKey
        && entry.scheduledDate <= endKey
    ),
    [entries, routineById, startKey, endKey]
  );

  const entriesByDate = useMemo(() => {
    const map = new Map();
    for (const entry of visibleEntries) {
      if (!map.has(entry.scheduledDate)) map.set(entry.scheduledDate, []);
      map.get(entry.scheduledDate).push(entry);
    }
    for (const list of map.values()) {
      list.sort((a, b) => {
        const orderA = Number(routineById.get(a.routineId)?.order) || 0;
        const orderB = Number(routineById.get(b.routineId)?.order) || 0;
        return orderA - orderB;
      });
    }
    return map;
  }, [visibleEntries, routineById]);

  const assignedRoutineIds = useMemo(
    () => new Set(visibleEntries.map((entry) => entry.routineId)),
    [visibleEntries]
  );
  const trayRoutines = useMemo(
    () => routines.filter((routine) => !assignedRoutineIds.has(routine.id)),
    [routines, assignedRoutineIds]
  );

  const selectedRoutine = selection ? routineById.get(selection.routineId) : null;
  const selectedEntryDate = selection?.entryId
    ? visibleEntries.find((entry) => entry.id === selection.entryId)?.scheduledDate || null
    : null;
  const interactionsDisabled = busy || entriesLoading;

  useEffect(() => {
    if (!selection) return;
    if (!routineById.has(selection.routineId) || (selection.entryId && !visibleEntries.some((entry) => entry.id === selection.entryId))) {
      setSelection(null);
    }
  }, [selection, routineById, visibleEntries]);

  useEffect(() => {
    if (!selection) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setSelection(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selection]);

  function cleanupDrag() {
    const active = dragRef.current;
    if (!active) return;
    window.removeEventListener("pointermove", active.onMove);
    window.removeEventListener("pointerup", active.onUp);
    window.removeEventListener("pointercancel", active.onCancel);
    try {
      active.handle?.releasePointerCapture?.(active.pointerId);
    } catch {
      // El puntero pudo liberarse solo.
    }
    document.body.style.userSelect = "";
    document.body.style.webkitUserSelect = "";
    if (document.body.style.cursor === "grabbing") document.body.style.cursor = "";
    dragRef.current = null;
  }

  useEffect(() => () => cleanupDrag(), []);

  function findDropTarget(x, y) {
    const element = document.elementFromPoint(x, y);
    if (!element) return null;
    const dayElement = element.closest?.("[data-calendar-day]");
    if (dayElement) return { type: "day", dateKey: dayElement.getAttribute("data-calendar-day") };
    if (element.closest?.("[data-calendar-tray]")) return { type: "tray" };
    return null;
  }

  function selectItem(routineId, entryId) {
    if (interactionsDisabled) return;
    setActionError("");
    setSelection((current) => {
      if (current?.routineId === routineId && (current?.entryId || null) === (entryId || null)) return null;
      return { routineId, entryId: entryId || null };
    });
  }

  async function persistAssignment({ routineId, entryId, dateKey }) {
    if (busy || entriesLoading) return false;
    setBusy(true);
    setActionError("");
    try {
      const res = entryId
        ? await api.put(`/cuenta/calendario/${entryId}`, { scheduledDate: dateKey })
        : await api.post("/cuenta/calendario", { routineId, scheduledDate: dateKey });
      const entry = res.data?.entry;
      if (!entry) throw new Error("Respuesta inválida");
      setEntries((current) => {
        const next = current.filter((item) => item.id !== entry.id && item.routineId !== entry.routineId);
        if (entry.scheduledDate >= startKey && entry.scheduledDate <= endKey) next.push(entry);
        return next;
      });
      setSelection(null);
      return true;
    } catch (err) {
      setActionError(err.response?.data?.error || "No pudimos guardar el cambio en el calendario.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function deleteEntry(entryId) {
    if (busy || entriesLoading) return;
    setBusy(true);
    setActionError("");
    try {
      await api.delete(`/cuenta/calendario/${entryId}`);
      setEntries((current) => current.filter((item) => item.id !== entryId));
      setSelection((current) => (current?.entryId === entryId ? null : current));
    } catch (err) {
      setActionError(err.response?.data?.error || "No pudimos quitar la rutina del calendario.");
    } finally {
      setBusy(false);
    }
  }

  function handleDayClick(dateKey) {
    if (interactionsDisabled || !selection || !selectedRoutine) return;
    if (selection.entryId && selectedEntryDate === dateKey) {
      setSelection(null);
      return;
    }
    persistAssignment({ routineId: selection.routineId, entryId: selection.entryId, dateKey });
  }

  async function moveEntryToToday(entry) {
    const saved = await persistAssignment({ routineId: entry.routineId, entryId: entry.id, dateKey: todayKey });
    if (saved && !(todayKey >= startKey && todayKey <= endKey)) {
      setWeekStart(getStartOfWeek(new Date()));
    }
  }

  function startDrag(event, item) {
    if (interactionsDisabled || dragRef.current) return;
    if (event.isPrimary === false) return;
    if (event.button !== undefined && event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();

    const pointerId = event.pointerId;
    const handle = event.currentTarget;
    const startX = event.clientX;
    const startY = event.clientY;
    setSelection(null);
    setActionError("");
    setDragOver(null);
    setDrag({ ...item, x: startX, y: startY });

    const onMove = (moveEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      if (moveEvent.cancelable) moveEvent.preventDefault();
      const x = moveEvent.clientX;
      const y = moveEvent.clientY;
      setDrag((current) => (current ? { ...current, x, y } : current));
      const target = findDropTarget(x, y);
      setDragOver((current) => {
        if (!target) return current === null ? current : null;
        if (current && current.type === target.type && current.dateKey === target.dateKey) return current;
        return target;
      });
    };

    const finish = (endEvent, cancelled) => {
      if (endEvent.pointerId !== pointerId) return;
      const target = cancelled ? null : findDropTarget(endEvent.clientX, endEvent.clientY);
      cleanupDrag();
      setDrag(null);
      setDragOver(null);
      if (!cancelled) handleDrop(item, target);
    };

    const onUp = (upEvent) => finish(upEvent, false);
    const onCancel = (cancelEvent) => finish(cancelEvent, true);

    dragRef.current = { pointerId, handle, onMove, onUp, onCancel };
    try {
      handle.setPointerCapture?.(pointerId);
    } catch {
      // Sin captura igual funcionan los listeners de window.
    }
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    document.body.style.userSelect = "none";
    document.body.style.webkitUserSelect = "none";
    document.body.style.cursor = "grabbing";
  }

  function handleDrop(item, target) {
    if (!target) return;
    if (target.type === "day") {
      if (item.entryId && item.dateKey === target.dateKey) return;
      persistAssignment({ routineId: item.routineId, entryId: item.entryId || null, dateKey: target.dateKey });
      return;
    }
    if (target.type === "tray" && item.entryId) {
      deleteEntry(item.entryId);
    }
  }

  function changeWeek(delta) {
    if (busy) return;
    cleanupDrag();
    setDrag(null);
    setDragOver(null);
    setSelection(null);
    setActionError("");
    setWeekStart((current) => addDays(current, delta * 7));
  }

  function goToCurrentWeek() {
    if (busy) return;
    cleanupDrag();
    setDrag(null);
    setDragOver(null);
    setSelection(null);
    setActionError("");
    setWeekStart(getStartOfWeek(new Date()));
  }

  return (
    <div>
      <header className="mb-6">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Organizá tu semana</p>
        <h1 className="mt-1 page-title">Mi calendario</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-cream-muted">
          Arrastrá tus rutinas a los días de la semana o tocá una rutina y luego un día. Podés mover las que te salteaste a hoy o a los próximos días.
        </p>
      </header>

      {packsError && <p role="alert" className="mb-4 animate-fade-in rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{packsError}</p>}
      {actionError && <p role="alert" className="mb-4 animate-fade-in rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{actionError}</p>}

      {packsLoading ? (
        <PageLoader label="Cargando calendario..." />
      ) : !packsError && activePacks.length === 0 ? (
        <div className="card p-8 text-center">
          <span className="icon-chip mx-auto mb-4"><Icon name="calendar" /></span>
          <p className="font-display text-lg font-bold">Todavía no tenés un pack activo</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-cream-muted">
            Cuando Karol te asigne un pack, tus rutinas van a aparecer acá para organizar tu semana.
          </p>
          <Link to="/packs" className="btn-primary mt-5">Ver packs</Link>
        </div>
      ) : !packsError && routines.length === 0 ? (
        <div className="card p-8 text-center">
          <span className="icon-chip mx-auto mb-4"><Icon name="dumbbell" /></span>
          <p className="font-display text-lg font-bold">Tu pack todavía no tiene rutinas activas</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-cream-muted">
            Cuando Karol habilite rutinas, vas a poder ubicarlas en los días de tu semana.
          </p>
          <Link to="/cuenta/packs" className="btn-secondary mt-5">Ver mis packs</Link>
        </div>
      ) : activePacks.length > 0 ? (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => changeWeek(-1)}
                aria-label="Semana anterior"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-line bg-ink-surface text-cream-muted transition-colors hover:border-coral/40 hover:text-coral disabled:opacity-40"
              >
                <Icon name="chevron-right" size={17} className="rotate-180" />
              </button>
              <p className="min-w-[160px] text-center text-xs font-bold text-cream sm:min-w-[190px] sm:text-sm" aria-live="polite">
                {weekLabel}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => changeWeek(1)}
                aria-label="Semana siguiente"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-ink-line bg-ink-surface text-cream-muted transition-colors hover:border-coral/40 hover:text-coral disabled:opacity-40"
              >
                <Icon name="chevron-right" size={17} />
              </button>
            </div>
            <div className="flex items-center gap-2">
              {busy && <span role="status" className="text-[11px] font-semibold text-coral">Guardando…</span>}
              {!isCurrentWeek && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={goToCurrentWeek}
                  className="rounded-full border border-coral/30 bg-coral/10 px-3 py-1.5 text-[11px] font-bold text-coral transition-colors hover:bg-coral hover:text-white disabled:opacity-40"
                >
                  Volver a hoy
                </button>
              )}
            </div>
          </div>

          {entriesError ? (
            <div role="alert" className="card p-6 text-center text-sm font-semibold text-coral-dim">{entriesError}</div>
          ) : entriesLoading ? (
            <PageLoader label="Cargando semana..." />
          ) : (
            <div aria-busy={busy}>
              {selection && selectedRoutine && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-coral/30 bg-coral/10 px-3 py-2 text-xs text-cream" role="status">
                  <p>
                    <span className="font-bold text-coral">{selectedRoutine.title}</span>{" "}
                    {selection.entryId ? "seleccionada. Tocá el día al que quieras moverla." : "seleccionada. Tocá el día donde quieras ubicarla."}
                  </p>
                  <button type="button" onClick={() => setSelection(null)} className="shrink-0 text-xs font-bold text-coral hover:underline">
                    Cancelar
                  </button>
                </div>
              )}

              <section className="mb-5" aria-label="Rutinas sin ubicar">
                <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold">Rutinas sin ubicar</h2>
                    <p className="text-[11px] text-cream-muted">
                      {drag?.entryId
                        ? "Soltá una rutina acá para quitarla del calendario."
                        : trayRoutines.length === 0
                          ? "Todas las rutinas de esta semana ya tienen un día."
                          : "Arrastrá una rutina a un día o tocá una rutina y después el día."}
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-cream-muted">
                    {visibleEntries.length} de {routines.length} ubicadas
                  </span>
                </div>
                <div
                  data-calendar-tray="true"
                  className={`rounded-[18px] border p-2.5 transition-colors ${
                    dragOver?.type === "tray" ? "border-coral bg-coral/10" : "border-ink-line bg-ink-surface/60"
                  }`}
                >
                  {trayRoutines.length === 0 ? (
                    <p className="px-1 py-1.5 text-center text-[11px] text-cream-muted">No hay rutinas pendientes de ubicar esta semana.</p>
                  ) : (
                    <div className="grid gap-2 sm:flex sm:flex-wrap">
                      {trayRoutines.map((routine) => (
                        <TrayRoutineCard
                          key={routine.id}
                          routine={routine}
                          selected={selection?.routineId === routine.id && !selection?.entryId}
                          disabled={interactionsDisabled}
                          onSelect={() => selectItem(routine.id, null)}
                          onDragStart={(event) => startDrag(event, {
                            routineId: routine.id,
                            entryId: null,
                            dateKey: null,
                            title: routine.title,
                            subtitle: routine.packName,
                          })}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </section>

              <section aria-label="Semana del calendario">
                <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-7">
                  {weekDays.map((day) => {
                    const dayEntries = entriesByDate.get(day.dateKey) || [];
                    const isDropTarget = dragOver?.type === "day" && dragOver.dateKey === day.dateKey;
                    const canPlace = !!selection && !!selectedRoutine;
                    const placementEnabled = canPlace && !interactionsDisabled;
                    const isSelectedEntryHere = !!selection?.entryId && selectedEntryDate === day.dateKey;
                    const placeLabel = isSelectedEntryHere ? "Dejar acá" : selection?.entryId ? "Mover acá" : "Ubicar acá";
                    const placeAriaLabel = isSelectedEntryHere
                      ? `Mantener ${selectedRoutine?.title || "la rutina"} el ${day.label} ${day.dayNumber}`
                      : `${selection?.entryId ? "Mover" : "Ubicar"} ${selectedRoutine?.title || "la rutina"} el ${day.label} ${day.dayNumber}`;
                    let cellClasses = "flex min-h-[108px] flex-col rounded-[18px] border p-2.5 transition-all xl:min-h-[168px] ";
                    if (isDropTarget) {
                      cellClasses += "border-coral bg-coral/10 shadow-soft ";
                    } else if (placementEnabled) {
                      cellClasses += "cursor-pointer border-dashed border-coral/60 bg-ink-surface hover:bg-coral/5 ";
                    } else if (canPlace) {
                      cellClasses += "border-dashed border-coral/40 bg-ink-surface ";
                    } else if (day.isToday) {
                      cellClasses += "border-coral/50 bg-coral/[0.04] ";
                    } else if (day.isPast) {
                      cellClasses += "border-ink-line bg-ink-raised/30 ";
                    } else {
                      cellClasses += "border-ink-line bg-ink-surface/70 ";
                    }

                    return (
                      <div
                        key={day.dateKey}
                        data-calendar-day={day.dateKey}
                        onClick={() => handleDayClick(day.dateKey)}
                        className={cellClasses}
                      >
                        <div className="mb-2 flex items-center justify-between gap-1">
                          <div className="flex items-baseline gap-1.5">
                            <span className={`text-[10px] font-extrabold uppercase tracking-wide ${day.isToday ? "text-coral" : "text-cream-muted"}`}>
                              {day.label}
                            </span>
                            <span className={`font-display text-lg font-extrabold leading-none ${day.isToday ? "text-coral" : "text-cream"}`}>
                              {day.dayNumber}
                            </span>
                          </div>
                          {day.isToday && <span className="rounded-full bg-coral px-1.5 py-0.5 text-[9px] font-bold text-white">Hoy</span>}
                        </div>

                        <div className="flex flex-1 flex-col gap-1.5">
                          {dayEntries.map((entry) => {
                            const routine = routineById.get(entry.routineId);
                            if (!routine) return null;
                            return (
                              <ScheduledRoutineCard
                                key={entry.id}
                                entry={entry}
                                routine={routine}
                                selected={selection?.entryId === entry.id}
                                disabled={interactionsDisabled}
                                isPastDate={day.isPast}
                                isToday={day.dateKey === todayKey}
                                onSelect={() => selectItem(entry.routineId, entry.id)}
                                onDragStart={(event) => startDrag(event, {
                                  routineId: entry.routineId,
                                  entryId: entry.id,
                                  dateKey: entry.scheduledDate,
                                  title: routine.title,
                                  subtitle: routine.packName,
                                })}
                                onRemove={() => deleteEntry(entry.id)}
                                onMoveToToday={() => moveEntryToToday(entry)}
                              />
                            );
                          })}
                          {!canPlace && dayEntries.length === 0 && drag && (
                            <div className={`flex flex-1 items-center justify-center rounded-[12px] border border-dashed px-1 py-2 text-center text-[10px] font-semibold ${
                              isDropTarget ? "border-coral bg-coral/5 text-coral" : "border-coral/30 text-coral/70"
                            }`}>
                              {isDropTarget ? "Soltar acá" : "Soltar una rutina"}
                            </div>
                          )}
                          {canPlace && (
                            <button
                              type="button"
                              disabled={interactionsDisabled}
                              onClick={(event) => {
                                event.stopPropagation();
                                handleDayClick(day.dateKey);
                              }}
                              aria-label={placeAriaLabel}
                              title={`${selectedRoutine.title} · ${day.label} ${day.dayNumber}`}
                              className={`${dayEntries.length === 0 ? "flex-1" : "mt-1"} flex min-h-8 w-full items-center justify-center rounded-[12px] border border-dashed px-1.5 py-1.5 text-[10px] font-extrabold transition-colors disabled:cursor-default disabled:opacity-50 ${
                                isSelectedEntryHere
                                  ? "border-ink-line bg-ink-raised/40 text-cream-muted hover:border-coral/50 hover:text-coral"
                                  : "border-coral/60 bg-coral/5 text-coral hover:bg-coral hover:text-white"
                              }`}
                            >
                              {placeLabel}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </>
      ) : null}

      {drag && (
        <div
          className="pointer-events-none fixed z-[70] w-44 -translate-x-1/2 -translate-y-1/2 rotate-1 rounded-[14px] border border-coral/50 bg-ink-surface px-2.5 py-2 text-left shadow-float"
          style={{ left: drag.x, top: drag.y }}
        >
          <p className="truncate text-[11px] font-bold text-cream">{drag.title}</p>
          <p className="mt-0.5 truncate text-[9px] text-cream-muted">{drag.subtitle}</p>
        </div>
      )}
    </div>
  );
}

function TrayRoutineCard({ routine, selected, disabled, onSelect, onDragStart }) {
  return (
    <div className={`flex min-h-11 w-full items-center gap-1 rounded-[14px] border px-1 py-1 transition-all sm:w-auto sm:max-w-[280px] ${
      selected ? "border-coral bg-coral/10 shadow-sm" : "border-ink-line bg-ink-surface hover:border-coral/40"
    }`}>
      <button
        type="button"
        disabled={disabled}
        onPointerDown={onDragStart}
        onClick={(event) => event.stopPropagation()}
        aria-label={`Arrastrar ${routine.title}`}
        title="Arrastrar a un día"
        className="flex h-7 w-7 shrink-0 touch-none select-none cursor-grab items-center justify-center rounded-lg text-cream-muted transition-colors hover:bg-coral/10 hover:text-coral active:cursor-grabbing disabled:cursor-default disabled:opacity-40"
      >
        <Icon name="grip" size={14} />
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
        aria-pressed={selected}
        title={`${routine.title} · ${routine.packName}`}
        className="min-w-0 flex-1 rounded-lg px-1 py-1 text-left disabled:cursor-default"
      >
        <span className="block truncate text-[11px] font-bold text-cream">{routine.title}</span>
        <span className="mt-0.5 block truncate text-[9px] text-cream-muted">
          {routine.packName}{routine.durationMinutes ? ` · ${routine.durationMinutes} min` : ""}
        </span>
      </button>
    </div>
  );
}

function ScheduledRoutineCard({
  entry,
  routine,
  selected,
  disabled,
  isPastDate,
  isToday,
  onSelect,
  onDragStart,
  onRemove,
  onMoveToToday,
}) {
  const canMoveToday = isPastDate && !isToday;
  return (
    <div
      onClick={(event) => event.stopPropagation()}
      className={`rounded-[14px] border p-1.5 transition-all ${
        selected ? "border-coral bg-coral/10 shadow-sm" : "border-ink-line bg-ink-surface hover:border-coral/40"
      }`}
    >
      <div className="flex items-start gap-1">
        <button
          type="button"
          disabled={disabled}
          onPointerDown={onDragStart}
          onClick={(event) => event.stopPropagation()}
          aria-label={`Arrastrar ${routine.title}`}
          title="Arrastrar a otro día"
          className="flex h-6 w-6 shrink-0 touch-none select-none cursor-grab items-center justify-center rounded-lg text-cream-muted transition-colors hover:bg-coral/10 hover:text-coral active:cursor-grabbing disabled:cursor-default disabled:opacity-40"
        >
          <Icon name="grip" size={13} />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={(event) => {
            event.stopPropagation();
            onSelect();
          }}
          aria-pressed={selected}
          title={`${routine.title} · ${routine.packName}`}
          className="min-w-0 flex-1 rounded-lg px-0.5 py-0.5 text-left disabled:cursor-default"
        >
          <span className="block break-words text-[11px] font-bold leading-snug text-cream">{routine.title}</span>
          <span className="mt-0.5 block truncate text-[9px] text-cream-muted">
            {routine.durationMinutes ? `${routine.durationMinutes} min` : "Rutina en video"}
          </span>
        </button>
      </div>

      {canMoveToday && (
        <button
          type="button"
          disabled={disabled}
          onClick={(event) => {
            event.stopPropagation();
            onMoveToToday();
          }}
          className="mt-1.5 w-full rounded-full bg-coral/10 px-1.5 py-1 text-[9px] font-bold leading-none text-coral transition-colors hover:bg-coral hover:text-white disabled:opacity-50"
        >
          Mover a hoy
        </button>
      )}

      <div className="mt-1.5 flex items-center justify-between gap-1">
        <span className="min-w-0 truncate text-[9px] text-cream-muted" title={routine.packName}>{routine.packName}</span>
        <div className="flex shrink-0 items-center">
          <Link
            to={`/rutinas/${routine.id}`}
            aria-label={`Ver ${routine.title}`}
            title="Ver rutina"
            className="flex h-6 w-6 items-center justify-center rounded-full text-cream-muted transition-colors hover:bg-coral/10 hover:text-coral"
          >
            <Icon name="play" size={11} />
          </Link>
          <button
            type="button"
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation();
              onRemove();
            }}
            aria-label={`Quitar ${routine.title} del calendario`}
            title="Quitar del calendario"
            className="flex h-6 w-6 items-center justify-center rounded-full text-cream-muted transition-colors hover:bg-coral/10 hover:text-coral disabled:opacity-40"
          >
            <Icon name="x" size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
