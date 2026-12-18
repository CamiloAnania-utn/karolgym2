import { useEffect, useMemo, useRef, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import VideoPlayer from "./VideoPlayer";
import { getPackImage } from "../utils/images";

const DEFAULT_SETS = 4;
const DEFAULT_REST = 180;
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

function emptySet(previous = null) {
  return {
    id: uid(),
    kg: previous ? String(Number(previous.weightKg)) : "",
    reps: previous?.repetitions ? String(previous.repetitions) : "",
    previous: previous ? `${Number(previous.weightKg)} kg × ${previous.repetitions || "—"}` : "—",
    done: false,
  };
}

function newExercise(name, previousLogs = []) {
  const ordered = [...previousLogs].sort((a, b) => {
    const dateDifference = new Date(a.performedAt) - new Date(b.performedAt);
    return dateDifference || (Number(a.setNumber) || 0) - (Number(b.setNumber) || 0);
  });
  const last = ordered[ordered.length - 1];
  const count = Math.max(DEFAULT_SETS, ordered.length);
  return {
    id: uid(),
    name,
    note: "",
    showNote: false,
    restEndsAt: null,
    sets: Array.from({ length: count }, (_, index) => emptySet(ordered[index] || last)),
  };
}

function readDraft(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return parsed?.startedAt && Array.isArray(parsed.exercises) ? parsed : null;
  } catch {
    return null;
  }
}

function formatTimer(seconds) {
  const value = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(value / 3600);
  const minutes = String(Math.floor((value % 3600) / 60)).padStart(2, "0");
  const secs = String(value % 60).padStart(2, "0");
  return hours ? `${hours}:${minutes}:${secs}` : `${minutes}:${secs}`;
}

export default function WorkoutSession({ routine, onExit, onFinish }) {
  const { user } = useAuth();
  const storageKey = `karolgym_workout_${user.id}_${routine.id}`;
  const savedDraft = useRef(readDraft(storageKey));
  const [session, setSession] = useState(() => savedDraft.current || { startedAt: Date.now(), exercises: [] });
  const [newExerciseName, setNewExerciseName] = useState("");
  const [showExerciseForm, setShowExerciseForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      document.body.style.overflow = previousOverflow;
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(session));
  }, [session, storageKey]);

  useEffect(() => {
    if (savedDraft.current) return;
    api.get(`/cuenta/rutinas/${routine.id}/pesos`)
      .then((res) => {
        const groups = new Map();
        res.data.previousWeek.forEach((log) => {
          const key = log.exerciseName.trim().toLocaleLowerCase("es");
          if (!groups.has(key)) groups.set(key, { name: log.exerciseName, logs: [] });
          groups.get(key).logs.push(log);
        });
        setSession((current) => current.exercises.length
          ? current
          : { ...current, exercises: [...groups.values()].map((group) => newExercise(group.name, group.logs)) });
      })
      .catch(() => {});
  }, [routine.id]);

  const completedSets = useMemo(
    () => session.exercises.flatMap((exercise) => exercise.sets.map((set) => ({ ...set, exerciseName: exercise.name }))).filter((set) => set.done),
    [session.exercises]
  );
  const volume = completedSets.reduce((sum, set) => sum + Number(set.kg || 0) * Number(set.reps || 0), 0);

  function updateExercise(exerciseId, updater) {
    setSession((current) => ({
      ...current,
      exercises: current.exercises.map((exercise) => exercise.id === exerciseId ? updater(exercise) : exercise),
    }));
  }

  function updateSet(exerciseId, setId, field, value) {
    updateExercise(exerciseId, (exercise) => ({
      ...exercise,
      sets: exercise.sets.map((set) => set.id === setId ? { ...set, [field]: value, done: false } : set),
    }));
  }

  function toggleSet(exerciseId, setId) {
    const exercise = session.exercises.find((item) => item.id === exerciseId);
    const set = exercise?.sets.find((item) => item.id === setId);
    if (!set) return;
    if (!set.done && (set.kg === "" || set.reps === "" || Number(set.kg) < 0 || Number(set.reps) < 1)) {
      setError("Completá kilos y repeticiones antes de marcar la serie. Para peso corporal usá 0 kg.");
      return;
    }
    setError("");
    updateExercise(exerciseId, (current) => ({
      ...current,
      sets: current.sets.map((item) => item.id === setId ? { ...item, done: !item.done } : item),
    }));
  }

  function addSet(exerciseId) {
    updateExercise(exerciseId, (exercise) => {
      const last = exercise.sets[exercise.sets.length - 1];
      return { ...exercise, sets: [...exercise.sets, { ...emptySet(), kg: last?.kg || "", reps: last?.reps || "" }] };
    });
  }

  function addExercise(event) {
    event.preventDefault();
    const name = newExerciseName.trim();
    if (!name) return;
    setSession((current) => ({ ...current, exercises: [...current.exercises, newExercise(name)] }));
    setNewExerciseName("");
    setShowExerciseForm(false);
    setError("");
  }

  function removeExercise(exerciseId) {
    if (!window.confirm("¿Quitar este ejercicio y sus series del borrador?")) return;
    setSession((current) => ({ ...current, exercises: current.exercises.filter((exercise) => exercise.id !== exerciseId) }));
  }

  function toggleRest(exerciseId) {
    updateExercise(exerciseId, (exercise) => ({
      ...exercise,
      restEndsAt: exercise.restEndsAt && exercise.restEndsAt > now ? null : now + DEFAULT_REST * 1000,
    }));
  }

  async function finishWorkout() {
    if (!completedSets.length) {
      setError("Marcá al menos una serie como completada para terminar el entreno.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const setsByExercise = new Map();
      const sets = completedSets.map((set) => {
        const setNumber = (setsByExercise.get(set.exerciseName) || 0) + 1;
        setsByExercise.set(set.exerciseName, setNumber);
        return {
          exerciseName: set.exerciseName,
          weightKg: Number(set.kg),
          repetitions: Number(set.reps),
          setNumber,
        };
      });
      await api.post(`/cuenta/rutinas/${routine.id}/entreno`, { sets });
      localStorage.removeItem(storageKey);
      onFinish();
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos guardar el entreno. Tu borrador sigue acá, intentá nuevamente.");
      setSaving(false);
    }
  }

  function discard() {
    if (!window.confirm("¿Descartar este entreno? Se eliminarán las series cargadas en el borrador.")) return;
    localStorage.removeItem(storageKey);
    onExit(false);
  }

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-ink text-cream">
      <header className="sticky top-0 z-30 border-b border-ink-line bg-ink/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button onClick={() => onExit(true)} className="flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-bold text-cream-muted hover:text-coral"><Icon name="chevron-down" /> Minimizar</button>
          <span className="hidden font-display text-2xl sm:block">Entreno</span>
          <button onClick={finishWorkout} disabled={saving} className="btn-primary !min-h-10 !px-5 !py-2">{saving ? "Guardando…" : "Terminar"}</button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-3 py-5 pb-12 sm:px-6">
        <section className="grid grid-cols-3 divide-x divide-ink-line rounded-[22px] border border-ink-line bg-ink-surface p-4 text-center shadow-card">
          <div><p className="text-[10px] text-cream-muted">Duración</p><p className="mt-1 font-display text-2xl text-coral">{formatTimer((now - session.startedAt) / 1000)}</p></div>
          <div><p className="text-[10px] text-cream-muted">Volumen</p><p className="mt-1 font-display text-2xl">{volume.toLocaleString("es-AR")} kg</p></div>
          <div><p className="text-[10px] text-cream-muted">Series</p><p className="mt-1 font-display text-2xl">{completedSets.length}</p></div>
        </section>

        <details className="card mt-4 overflow-hidden shadow-none">
          <summary className="cursor-pointer list-none p-4 text-sm font-bold text-coral">Ver video de la rutina</summary>
          <div className="px-4 pb-4"><VideoPlayer src={routine.videoUrl} poster={getPackImage(routine.subPack.pack)} /></div>
        </details>

        {error && <p role="alert" className="mt-4 rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{error}</p>}

        <div className="mt-5 space-y-4">
          {session.exercises.map((exercise) => {
            const restRemaining = exercise.restEndsAt ? Math.max(0, Math.ceil((exercise.restEndsAt - now) / 1000)) : 0;
            return (
              <section key={exercise.id} className="card overflow-hidden shadow-none">
                <div className="flex items-center justify-between gap-3 border-b border-ink-line p-4">
                  <p className="font-subtitle text-sm font-bold text-coral sm:text-base">{exercise.name}</p>
                  <button onClick={() => removeExercise(exercise.id)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-cream-muted hover:bg-coral/10 hover:text-coral" aria-label={`Quitar ${exercise.name}`}>×</button>
                </div>
                <div className="flex flex-wrap items-center gap-2 px-3 pt-3">
                  <button onClick={() => toggleRest(exercise.id)} className={`rounded-full px-3 py-2 text-xs font-bold ${restRemaining ? "bg-coral text-white" : "bg-coral/10 text-coral"}`}>
                    <Icon name="clock" size={14} className="mr-1 inline" /> Descanso: {formatTimer(restRemaining || DEFAULT_REST)}
                  </button>
                  <button onClick={() => updateExercise(exercise.id, (current) => ({ ...current, showNote: !current.showNote }))} className="rounded-full bg-ink-raised px-3 py-2 text-xs font-bold text-cream-muted"><Icon name="clipboard" size={14} className="mr-1 inline" /> Nota</button>
                </div>
                {exercise.showNote && <textarea className="input mx-3 mt-3 !w-[calc(100%-1.5rem)]" rows={2} placeholder="Notas del ejercicio…" value={exercise.note} onChange={(event) => updateExercise(exercise.id, (current) => ({ ...current, note: event.target.value }))} />}

                <div className="mt-3 px-2 pb-3">
                  <div className="grid grid-cols-[26px_1fr_64px_56px_34px] items-center gap-1.5 px-1 py-2 text-[9px] font-bold uppercase tracking-wide text-cream-muted sm:grid-cols-[35px_1fr_90px_75px_40px]">
                    <span>Serie</span><span>Anterior</span><span>KG</span><span>Reps</span><span />
                  </div>
                  {exercise.sets.map((set, index) => (
                    <div key={set.id} className={`grid grid-cols-[26px_1fr_64px_56px_34px] items-center gap-1.5 rounded-xl px-1 py-2 sm:grid-cols-[35px_1fr_90px_75px_40px] ${set.done ? "bg-moss/5" : ""}`}>
                      <span className="text-center text-xs font-bold">{index + 1}</span>
                      <span className="truncate text-[10px] text-cream-muted sm:text-xs">{set.previous}</span>
                      <input type="number" min="0" max="500" step="0.5" aria-label={`Kilos serie ${index + 1}`} className="w-full rounded-lg border border-ink-line bg-white/70 px-1.5 py-2 text-center text-xs font-bold outline-none focus:border-coral" value={set.kg} onChange={(event) => updateSet(exercise.id, set.id, "kg", event.target.value)} />
                      <input type="number" min="1" max="1000" step="1" aria-label={`Repeticiones serie ${index + 1}`} className="w-full rounded-lg border border-ink-line bg-white/70 px-1.5 py-2 text-center text-xs font-bold outline-none focus:border-coral" value={set.reps} onChange={(event) => updateSet(exercise.id, set.id, "reps", event.target.value)} />
                      <button onClick={() => toggleSet(exercise.id, set.id)} className={`flex h-8 w-8 items-center justify-center rounded-xl border ${set.done ? "border-moss bg-moss text-white" : "border-ink-line text-cream-muted hover:border-coral hover:text-coral"}`} aria-label={set.done ? `Desmarcar serie ${index + 1}` : `Completar serie ${index + 1}`}><Icon name="check" size={16} /></button>
                    </div>
                  ))}
                  <button onClick={() => addSet(exercise.id)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-ink-raised py-3 text-xs font-bold text-cream hover:text-coral"><Icon name="plus" size={16} /> Agregar serie</button>
                </div>
              </section>
            );
          })}
        </div>

        {session.exercises.length === 0 && <div className="card mt-5 p-7 text-center text-sm text-cream-muted">Todavía no hay ejercicios. Agregá el primero para armar tu entreno.</div>}

        {showExerciseForm ? (
          <form onSubmit={addExercise} className="card mt-4 flex flex-col gap-3 p-4 sm:flex-row">
            <input autoFocus className="input" maxLength={120} required placeholder="Nombre del ejercicio" value={newExerciseName} onChange={(event) => setNewExerciseName(event.target.value)} />
            <button type="submit" className="btn-primary shrink-0">Agregar</button>
            <button type="button" onClick={() => setShowExerciseForm(false)} className="btn-secondary shrink-0">Cancelar</button>
          </form>
        ) : (
          <button onClick={() => setShowExerciseForm(true)} className="btn-primary mt-5 w-full"><Icon name="plus" size={18} /> Agregar ejercicio</button>
        )}

        <button onClick={discard} className="mx-auto mt-6 block rounded-full px-5 py-2 text-sm font-bold text-coral hover:bg-coral/5">Descartar entreno</button>
      </main>
    </div>
  );
}
