import { useEffect, useMemo, useState } from "react";
import api from "../api/client";
import Icon from "./Icon";

function bestByExercise(logs) {
  const records = new Map();
  logs.forEach((log) => {
    const key = log.exerciseName.trim().toLocaleLowerCase("es");
    const current = records.get(key);
    if (!current || Number(log.weightKg) > Number(current.weightKg)) records.set(key, log);
  });
  return records;
}

function weightText(log) {
  return `${Number(log.weightKg).toLocaleString("es-AR")} kg${log.repetitions ? ` × ${log.repetitions} reps` : ""}`;
}

function groupByExerciseAndDay(logs) {
  const groups = new Map();
  [...logs]
    .sort((a, b) => new Date(a.performedAt) - new Date(b.performedAt))
    .forEach((log) => {
      const date = new Date(log.performedAt);
      const dayKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      const key = `${log.exerciseName.trim().toLocaleLowerCase("es")}|${dayKey}`;
      if (!groups.has(key)) {
        groups.set(key, { key, exerciseName: log.exerciseName, date, logs: [] });
      }
      groups.get(key).logs.push(log);
    });
  return [...groups.values()].sort((a, b) => b.date - a.date);
}

export default function RoutineWeights({ routineId }) {
  const [currentWeek, setCurrentWeek] = useState([]);
  const [previousWeek, setPreviousWeek] = useState([]);
  const [form, setForm] = useState({ exerciseName: "", weightKg: "", repetitions: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadWeights() {
    try {
      const res = await api.get(`/cuenta/rutinas/${routineId}/pesos`);
      setCurrentWeek(res.data.currentWeek);
      setPreviousWeek(res.data.previousWeek);
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos cargar los pesos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
    loadWeights();
  }, [routineId]);

  const previousRecords = useMemo(() => [...bestByExercise(previousWeek).values()], [previousWeek]);
  const currentRecords = useMemo(() => bestByExercise(currentWeek), [currentWeek]);
  const currentGroups = useMemo(() => groupByExerciseAndDay(currentWeek), [currentWeek]);
  const exerciseNames = useMemo(
    () => [...new Set([...previousWeek, ...currentWeek].map((log) => log.exerciseName))],
    [previousWeek, currentWeek]
  );

  async function submitWeight(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.post(`/cuenta/rutinas/${routineId}/pesos`, form);
      setForm((current) => ({ ...current, weightKg: "", repetitions: "" }));
      await loadWeights();
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos guardar el peso.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteWeight(id) {
    setError("");
    try {
      await api.delete(`/cuenta/pesos/${id}`);
      await loadWeights();
    } catch {
      setError("No pudimos eliminar el registro.");
    }
  }

  return (
    <section className="card mt-8 p-5 sm:p-6" aria-labelledby="weights-title">
      <div className="flex items-start gap-3">
        <span className="icon-chip"><Icon name="dumbbell" /></span>
        <div>
          <h2 id="weights-title" className="font-display text-3xl">Mis pesos</h2>
          <p className="mt-1 text-xs leading-relaxed text-cream-muted">Registrá cómo entrenaste hoy y compará con tu semana anterior.</p>
        </div>
      </div>

      <form onSubmit={submitWeight} className="mt-5 grid gap-3 sm:grid-cols-[1.4fr_0.8fr_0.8fr_auto]">
        <div>
          <label className="label" htmlFor={`exercise-${routineId}`}>Ejercicio</label>
          <input id={`exercise-${routineId}`} className="input" list={`exercises-${routineId}`} required maxLength={120} placeholder="Ej. Sentadilla" value={form.exerciseName} onChange={(event) => setForm({ ...form, exerciseName: event.target.value })} />
          <datalist id={`exercises-${routineId}`}>{exerciseNames.map((name) => <option key={name} value={name} />)}</datalist>
        </div>
        <div>
          <label className="label" htmlFor={`weight-${routineId}`}>Peso (kg)</label>
          <input id={`weight-${routineId}`} className="input" type="number" min="0" max="500" step="0.5" required placeholder="20" value={form.weightKg} onChange={(event) => setForm({ ...form, weightKg: event.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor={`reps-${routineId}`}>Reps.</label>
          <input id={`reps-${routineId}`} className="input" type="number" min="1" max="1000" step="1" placeholder="12" value={form.repetitions} onChange={(event) => setForm({ ...form, repetitions: event.target.value })} />
        </div>
        <button type="submit" disabled={saving} className="btn-primary self-end !px-5"><Icon name="plus" size={17} /> {saving ? "Guardando…" : "Agregar"}</button>
      </form>
      {error && <p role="alert" className="mt-3 rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dim">{error}</p>}

      <div className="mt-7">
        <h3 className="font-subtitle text-sm font-bold">Mejores marcas de la semana anterior</h3>
        {!loading && previousRecords.length === 0 && <p className="mt-3 rounded-2xl bg-ink p-4 text-sm text-cream-muted">Todavía no hay pesos de la semana anterior para comparar.</p>}
        <div className="mt-3 space-y-3">
          {previousRecords.map((record) => {
            const current = currentRecords.get(record.exerciseName.trim().toLocaleLowerCase("es"));
            const difference = current ? Number(current.weightKg) - Number(record.weightKg) : null;
            return (
              <div key={record.id} className="rounded-2xl bg-[#F7E7D7] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-subtitle text-sm font-bold">{record.exerciseName}</p>
                    <p className="mt-1 text-xs text-cream-muted">Semana anterior: <strong className="text-cream">{weightText(record)}</strong></p>
                    {current && <p className="mt-1 text-xs text-cream-muted">Esta semana: <strong className="text-cream">{weightText(current)}</strong></p>}
                  </div>
                  {difference !== null && (
                    <span className={`badge shrink-0 border-transparent ${difference >= 0 ? "bg-moss/10 text-moss" : "bg-coral/10 text-coral-dim"}`}>
                      {difference > 0 ? "+" : ""}{difference.toLocaleString("es-AR")} kg
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {currentGroups.length > 0 && (
        <div className="mt-7">
          <h3 className="font-subtitle text-sm font-bold">Registros de esta semana</h3>
          <div className="mt-3 space-y-3">
            {currentGroups.map((group, groupIndex) => (
              <div key={group.key} className="rounded-2xl border border-ink-line p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-subtitle text-sm font-bold">{group.exerciseName}</p>
                  <p className="shrink-0 text-[11px] text-cream-muted">
                    {group.date.toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" })}
                  </p>
                </div>
                <div className="mt-2 divide-y divide-ink-line">
                  {group.logs.map((log, index) => (
                    <div key={log.id} className="flex items-center gap-3 py-2">
                      <span className="w-14 shrink-0 text-[10px] font-bold uppercase tracking-wide text-cream-muted">Serie {log.setNumber || index + 1}</span>
                      <p className="min-w-0 flex-1 truncate text-sm font-semibold">{weightText(log)}</p>
                      <button onClick={() => deleteWeight(log.id)} className="shrink-0 rounded-full px-3 py-1.5 text-xs font-bold text-coral hover:bg-coral/5" aria-label={`Eliminar serie ${log.setNumber || index + 1} de ${log.exerciseName}`}>Eliminar</button>
                    </div>
                  ))}
                </div>
                {group.logs.length > 1 && (
                  <p className="mt-1 text-[11px] text-cream-muted">{group.logs.length} series registradas · volumen {group.logs.reduce((sum, log) => sum + Number(log.weightKg) * Number(log.repetitions || 0), 0).toLocaleString("es-AR")} kg</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {loading && <p className="mt-5 text-sm text-cream-muted">Cargando pesos…</p>}
    </section>
  );
}
