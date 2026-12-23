import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import VideoPlayer from "./VideoPlayer";
import WeightIllustration from "./WeightIllustration";
import ExerciseVideoModal from "./ExerciseVideoModal";
import { getPackImage } from "../utils/images";

const DEFAULT_SETS = 4;
const DEFAULT_REST = 180;
const REST_OPTIONS = [30, 45, 60, 90, 120, 180, 240, 300];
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

function newExercise(name, previousLogs = [], restSeconds = DEFAULT_REST, setCount = null, videoUrl = null) {
  const ordered = [...previousLogs].sort((a, b) => {
    const dateDifference = new Date(a.performedAt) - new Date(b.performedAt);
    return dateDifference || (Number(a.setNumber) || 0) - (Number(b.setNumber) || 0);
  });
  const last = ordered[ordered.length - 1];
  const fallbackCount = Math.max(DEFAULT_SETS, ordered.length);
  const count = Number.isInteger(setCount) && setCount > 0 ? setCount : fallbackCount;
  return {
    id: uid(),
    name,
    videoUrl: videoUrl || null,
    note: "",
    showNote: false,
    restSeconds,
    restEndsAt: null,
    restEnded: false,
    sets: Array.from({ length: count }, (_, index) => emptySet(ordered[index] || last)),
  };
}

function routineExerciseConfigs(routine) {
  const list = Array.isArray(routine?.exercises) ? routine.exercises : [];
  return list
    .map((item) => {
      const name = String(item?.name || "").trim();
      const sets = Number(item?.sets);
      const videoUrl = typeof item?.videoUrl === "string" && item.videoUrl.trim() ? item.videoUrl.trim() : null;
      return name && Number.isInteger(sets) && sets >= 1 && sets <= 20 ? { name, sets, videoUrl } : null;
    })
    .filter(Boolean);
}

function buildInitialExercises(routine, restSeconds) {
  return routineExerciseConfigs(routine).map(({ name, sets, videoUrl }) => newExercise(name, [], restSeconds, sets, videoUrl));
}

function buildExerciseVideoMap(routine) {
  const map = new Map();
  for (const config of routineExerciseConfigs(routine)) {
    if (config.videoUrl) map.set(config.name.toLocaleLowerCase("es"), config.videoUrl);
  }
  return map;
}

function groupPreviousLogs(logs) {
  const groups = new Map();
  for (const log of logs || []) {
    const key = String(log.exerciseName || "").trim().toLocaleLowerCase("es");
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, { name: log.exerciseName, logs: [] });
    groups.get(key).logs.push(log);
  }
  return groups;
}

function previousLabel(log) {
  return `${Number(log.weightKg)} kg × ${log.repetitions || "—"}`;
}

// Completa los valores vacios de la sesion con lo levantado la semana anterior,
// sin pisar nada que la usuaria ya haya escrito.
function applyPreviousLogs(exercises, logs) {
  const groups = groupPreviousLogs(logs);
  return exercises.map((exercise) => {
    const group = groups.get(String(exercise.name || "").trim().toLocaleLowerCase("es"));
    if (!group) return exercise;
    const ordered = [...group.logs].sort((a, b) => {
      const dateDifference = new Date(a.performedAt) - new Date(b.performedAt);
      return dateDifference || (Number(a.setNumber) || 0) - (Number(b.setNumber) || 0);
    });
    const last = ordered[ordered.length - 1];
    return {
      ...exercise,
      sets: exercise.sets.map((set, index) => {
        const log = ordered[index] || last;
        if (!log) return set;
        const untouched = !set.done && (set.kg === "" || set.kg === undefined) && (set.reps === "" || set.reps === undefined);
        return {
          ...set,
          previous: previousLabel(log),
          kg: untouched ? String(Number(log.weightKg)) : set.kg,
          reps: untouched && log.repetitions ? String(log.repetitions) : set.reps,
        };
      }),
    };
  });
}

function normalizeSession(session, fallbackRest) {
  if (!session?.startedAt || !Array.isArray(session.exercises)) return null;
  return {
    ...session,
    exercises: session.exercises.map((exercise) => {
      const restSeconds = Number(exercise.restSeconds);
      const restEndsAt = exercise.restEndsAt && exercise.restEndsAt > Date.now() ? exercise.restEndsAt : null;
      return {
        ...exercise,
        restSeconds: Number.isInteger(restSeconds) && restSeconds >= 10 && restSeconds <= 900 ? restSeconds : fallbackRest,
        restEndsAt,
        restEnded: restEndsAt ? false : Boolean(exercise.restEnded),
        sets: Array.isArray(exercise.sets) ? exercise.sets : [],
      };
    }),
  };
}

function readDraft(key, fallbackRest) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return normalizeSession(parsed, fallbackRest);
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

// Misma validacion que aplica el backend, pero con un mensaje claro por ejercicio/serie.
function validateSet(set, exerciseName, setNumber) {
  const name = String(exerciseName || "Ejercicio").trim() || "Ejercicio";
  if (set.kg === "" || set.reps === "" || set.kg === null || set.kg === undefined || set.reps === null || set.reps === undefined) {
    return `En ${name}, serie ${setNumber}: completá kilos y repeticiones. Para peso corporal usá 0 kg.`;
  }
  const weightKg = Number(set.kg);
  if (!Number.isFinite(weightKg) || weightKg < 0 || weightKg > 500) {
    return `En ${name}, serie ${setNumber}: los kilos tienen que estar entre 0 y 500.`;
  }
  const repetitions = Number(set.reps);
  if (!Number.isInteger(repetitions) || repetitions < 1 || repetitions > 1000) {
    return `En ${name}, serie ${setNumber}: las repeticiones tienen que ser un número entero entre 1 y 1000.`;
  }
  return null;
}

function findCompletedSetError(exercises) {
  for (const exercise of exercises) {
    let setNumber = 0;
    for (const set of exercise.sets || []) {
      if (!set.done) continue;
      setNumber += 1;
      const message = validateSet(set, exercise.name, setNumber);
      if (message) return message;
    }
  }
  return null;
}

const WEIGHT_ANALOGIES = [
  { id: "elephant", minKg: 6000, unitKg: 6000, one: "un elefante adulto", many: "{n} elefantes adultos" },
  { id: "car", minKg: 1500, unitKg: 1500, one: "un auto chico", many: "{n} autos chicos" },
  { id: "piano", minKg: 300, unitKg: 300, one: "un piano de cola", many: "{n} pianos de cola" },
  { id: "backpack", minKg: 40, unitKg: 40, one: "una mochila bien cargada", many: "{n} mochilas bien cargadas" },
  { id: "kettlebell", minKg: 0, unitKg: 8, one: "una pesa rusa", many: "{n} pesas rusas" },
];

function buildVolumeAnalogy(volumeKg) {
  if (volumeKg <= 0) {
    return {
      text: "Hoy sumaste técnica y constancia: el peso llega con el tiempo.",
      type: "sparkles",
      alt: "Destellos que representan tu esfuerzo",
    };
  }

  const analogy = WEIGHT_ANALOGIES.find((item) => volumeKg >= item.minKg) || WEIGHT_ANALOGIES[WEIGHT_ANALOGIES.length - 1];
  const amount = Math.max(1, Math.floor(volumeKg / analogy.unitKg));
  const phrase = amount === 1 ? analogy.one : analogy.many.replace("{n}", amount.toLocaleString("es-AR"));
  const formattedVolume = volumeKg.toLocaleString("es-AR", { maximumFractionDigits: 1 });

  return {
    text: `Levantaste ${formattedVolume} kg en total: ¡es como levantar ${phrase}!`,
    type: analogy.id,
    alt: `Ilustración de ${phrase}`,
  };
}

function ConfirmDialog({ title, description, details = [], confirmLabel, cancelLabel = "Cancelar", onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  useEffect(() => {
    cancelRef.current?.focus();
    function handleKeyDown(event) {
      if (event.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end justify-center bg-ink/80 p-3 backdrop-blur-sm animate-fade-in sm:items-center sm:p-6"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="workout-confirm-title"
      aria-describedby="workout-confirm-description"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-[26px] border border-ink-line bg-ink-surface p-5 text-cream shadow-float animate-slide-up sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-coral/15 text-coral">
            <Icon name="trash" size={20} />
          </span>
          <div className="min-w-0">
            <h2 id="workout-confirm-title" className="font-display text-xl font-extrabold">{title}</h2>
            <p id="workout-confirm-description" className="mt-1.5 text-sm leading-relaxed text-cream-muted">{description}</p>
          </div>
        </div>
        {details.length > 0 && (
          <ul className="mt-4 space-y-1.5 rounded-2xl border border-ink-line bg-ink p-3 text-xs text-cream/85">
            {details.map((detail) => (
              <li key={detail} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-coral" />
                {detail}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" onClick={onCancel} className="btn-secondary !min-h-11 w-full !px-4 !py-2 text-sm sm:w-auto">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-coral px-5 py-2 text-sm font-bold text-ink shadow-sm transition-all hover:bg-coral-dim active:scale-[0.98] sm:w-auto"
          >
            <Icon name="trash" size={15} /> {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function WorkoutSession({ routine, onExit, onFinish }) {
  const { user } = useAuth();
  const storageKey = `karolgym_workout_${user.id}_${routine.id}`;
  const restPreferenceKey = `karolgym_rest_seconds_${user.id}`;
  const initialRestPreference = (() => {
    const saved = Number(localStorage.getItem(restPreferenceKey));
    return Number.isInteger(saved) && saved >= 10 && saved <= 900 ? saved : DEFAULT_REST;
  })();
  const savedDraft = useRef(readDraft(storageKey, initialRestPreference));
  const [restPreference, setRestPreference] = useState(initialRestPreference);
  const [session, setSession] = useState(() => {
    const plannedExercises = buildInitialExercises(routine, initialRestPreference);
    if (savedDraft.current) {
      return savedDraft.current.exercises.length
        ? savedDraft.current
        : { ...savedDraft.current, exercises: plannedExercises };
    }
    return { startedAt: Date.now(), exercises: plannedExercises };
  });
  const [newExerciseName, setNewExerciseName] = useState("");
  const [showExerciseForm, setShowExerciseForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summaryDuration, setSummaryDuration] = useState(0);
  const [comment, setComment] = useState("");
  const [techniqueVideo, setTechniqueVideo] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const closeConfirmDialog = useCallback(() => setConfirmDialog(null), []);
  const exerciseVideoMap = useMemo(() => buildExerciseVideoMap(routine), [routine]);
  const audioContextRef = useRef(null);
  const notifiedRestRef = useRef(new Set());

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
    api.get(`/cuenta/rutinas/${routine.id}/pesos`)
      .then((res) => {
        const logs = res.data.previousWeek || [];
        setSession((current) => {
          if (current.exercises.length) {
            return { ...current, exercises: applyPreviousLogs(current.exercises, logs) };
          }
          // Compatibilidad con rutinas viejas sin ejercicios configurados:
          // si hay historial, lo usamos como punto de partida.
          const groups = groupPreviousLogs(logs);
          if (!groups.size) return current;
          return {
            ...current,
            exercises: [...groups.values()].map((group) => newExercise(group.name, group.logs, initialRestPreference)),
          };
        });
      })
      .catch(() => {});
  }, [routine.id]);

  function getAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      let ctx = audioContextRef.current;
      if (!ctx || ctx.state === "closed") {
        ctx = new AudioCtx();
        audioContextRef.current = ctx;
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    } catch {
      return null;
    }
  }

  function primeAudio() {
    getAudioContext();
  }

  function playRestFinishedFeedback() {
    try {
      const ctx = getAudioContext();
      if (ctx) {
        const start = ctx.currentTime;
        [0, 0.22].forEach((offset, index) => {
          const oscillator = ctx.createOscillator();
          const gain = ctx.createGain();
          oscillator.type = "sine";
          oscillator.frequency.value = index === 0 ? 880 : 1174.66;
          gain.gain.setValueAtTime(0.0001, start + offset);
          gain.gain.exponentialRampToValueAtTime(0.28, start + offset + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.2);
          oscillator.connect(gain);
          gain.connect(ctx.destination);
          oscillator.start(start + offset);
          oscillator.stop(start + offset + 0.22);
        });
      }
    } catch {
      // El aviso sonoro es opcional: si el navegador lo bloquea, seguimos igual.
    }
    try {
      navigator.vibrate?.([200, 120, 200]);
    } catch {
      // Vibración no soportada o bloqueada.
    }
  }

  // Detecta descansos terminados: avisa una sola vez con sonido y vibración.
  useEffect(() => {
    const finished = session.exercises.filter((exercise) => exercise.restEndsAt && exercise.restEndsAt <= now);
    if (!finished.length) return;
    let shouldNotify = false;
    finished.forEach((exercise) => {
      const key = `${exercise.id}:${exercise.restEndsAt}`;
      if (!notifiedRestRef.current.has(key)) {
        notifiedRestRef.current.add(key);
        shouldNotify = true;
      }
    });
    if (shouldNotify) playRestFinishedFeedback();
    setSession((current) => ({
      ...current,
      exercises: current.exercises.map((exercise) => (
        exercise.restEndsAt && exercise.restEndsAt <= now
          ? { ...exercise, restEndsAt: null, restEnded: true }
          : exercise
      )),
    }));
  }, [now, session.exercises]);

  const completedSets = useMemo(
    () => session.exercises.flatMap((exercise) => exercise.sets.map((set) => ({ ...set, exerciseName: exercise.name }))).filter((set) => set.done),
    [session.exercises]
  );
  const volume = completedSets.reduce((sum, set) => sum + Number(set.kg || 0) * Number(set.reps || 0), 0);
  const completedExerciseCount = new Set(completedSets.map((set) => set.exerciseName.trim().toLocaleLowerCase("es"))).size;
  const volumeAnalogy = useMemo(() => buildVolumeAnalogy(volume), [volume]);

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

  function startRest(exerciseId) {
    primeAudio();
    const exercise = session.exercises.find((item) => item.id === exerciseId);
    const seconds = Number(exercise?.restSeconds) || restPreference || DEFAULT_REST;
    updateExercise(exerciseId, (current) => ({
      ...current,
      restEndsAt: Date.now() + seconds * 1000,
      restEnded: false,
    }));
  }

  function toggleSet(exerciseId, setId) {
    const exercise = session.exercises.find((item) => item.id === exerciseId);
    const set = exercise?.sets.find((item) => item.id === setId);
    if (!set) return;
    const completing = !set.done;
    if (completing) {
      const setNumber = exercise.sets.findIndex((item) => item.id === setId) + 1;
      const validationError = validateSet(set, exercise.name, setNumber);
      if (validationError) {
        setError(validationError);
        return;
      }
    }
    setError("");
    const restSeconds = Number(exercise?.restSeconds) || restPreference || DEFAULT_REST;
    if (completing) primeAudio();
    updateExercise(exerciseId, (current) => ({
      ...current,
      // Al completar una serie arranca automáticamente el descanso configurado.
      ...(completing ? { restEndsAt: Date.now() + restSeconds * 1000, restEnded: false } : {}),
      sets: current.sets.map((item) => item.id === setId ? { ...item, done: !item.done } : item),
    }));
  }

  function addSet(exerciseId) {
    updateExercise(exerciseId, (exercise) => {
      const last = exercise.sets[exercise.sets.length - 1];
      return { ...exercise, sets: [...exercise.sets, { ...emptySet(), kg: last?.kg || "", reps: last?.reps || "" }] };
    });
  }

  function performRemoveSet(exerciseId, setId) {
    updateExercise(exerciseId, (current) => ({
      ...current,
      sets: current.sets.filter((item) => item.id !== setId),
    }));
  }

  function removeSet(exerciseId, setId) {
    const exercise = session.exercises.find((item) => item.id === exerciseId);
    const set = exercise?.sets.find((item) => item.id === setId);
    if (!set) return;
    const hasData = set.done || set.kg !== "" || set.reps !== "";
    if (!hasData) {
      performRemoveSet(exerciseId, setId);
      return;
    }
    const setNumber = exercise.sets.findIndex((item) => item.id === setId) + 1;
    setConfirmDialog({
      title: "¿Eliminar esta serie?",
      description: `Se borrarán los datos cargados en la serie ${setNumber} de ${exercise.name}. Esta acción no se puede deshacer.`,
      details: [
        set.kg !== "" ? `${set.kg} kg` : null,
        set.reps !== "" ? `${set.reps} reps` : null,
        set.done ? "Marcada como completada" : null,
      ].filter(Boolean),
      confirmLabel: "Eliminar serie",
      onConfirm: () => {
        performRemoveSet(exerciseId, setId);
        setConfirmDialog(null);
      },
    });
  }

  function changeRest(exerciseId, rawSeconds) {
    const seconds = Number(rawSeconds);
    if (!Number.isInteger(seconds) || seconds < 10 || seconds > 900) return;
    setRestPreference(seconds);
    try {
      localStorage.setItem(restPreferenceKey, String(seconds));
    } catch {
      // Sin persistencia disponible: igual aplica para esta sesión.
    }
    updateExercise(exerciseId, (exercise) => ({ ...exercise, restSeconds: seconds }));
  }

  function addExercise(event) {
    event.preventDefault();
    const name = newExerciseName.trim();
    if (!name) return;
    setSession((current) => ({ ...current, exercises: [...current.exercises, newExercise(name, [], restPreference)] }));
    setNewExerciseName("");
    setShowExerciseForm(false);
    setError("");
  }

  function removeExercise(exerciseId) {
    const exercise = session.exercises.find((item) => item.id === exerciseId);
    if (!exercise) return;
    const loadedSets = exercise.sets.filter((set) => set.done || set.kg !== "" || set.reps !== "").length;
    const setCount = exercise.sets.length;
    setConfirmDialog({
      title: "¿Quitar este ejercicio?",
      description: loadedSets > 0
        ? `Se quitará "${exercise.name}" junto con sus ${setCount} ${setCount === 1 ? "serie" : "series"} del entreno. Tiene datos cargados que se van a perder.`
        : `Se quitará "${exercise.name}" y sus ${setCount} ${setCount === 1 ? "serie" : "series"} del borrador del entreno.`,
      details: [
        loadedSets > 0 ? `${loadedSets} ${loadedSets === 1 ? "serie con datos cargados" : "series con datos cargados"}` : null,
        exercise.note?.trim() ? "Tiene una nota escrita" : null,
        "Esta acción no se puede deshacer",
      ].filter(Boolean),
      confirmLabel: "Quitar ejercicio",
      onConfirm: () => {
        setSession((current) => ({ ...current, exercises: current.exercises.filter((item) => item.id !== exerciseId) }));
        setConfirmDialog(null);
      },
    });
  }

  function toggleRest(exerciseId) {
    const exercise = session.exercises.find((item) => item.id === exerciseId);
    if (!exercise) return;
    if (exercise.restEndsAt && exercise.restEndsAt > Date.now()) {
      updateExercise(exerciseId, (current) => ({ ...current, restEndsAt: null, restEnded: false }));
    } else {
      startRest(exerciseId);
    }
  }

  function openSummary() {
    if (!completedSets.length) {
      setError("Marcá al menos una serie como completada para terminar el entreno.");
      return;
    }
    const validationError = findCompletedSetError(session.exercises);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setSummaryDuration(Math.max(0, Math.round((Date.now() - session.startedAt) / 1000)));
    setSummaryOpen(true);
  }

  async function finishWorkout() {
    if (!completedSets.length) {
      setError("Marcá al menos una serie como completada para terminar el entreno.");
      setSummaryOpen(false);
      return;
    }
    const validationError = findCompletedSetError(session.exercises);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const setsByExercise = new Map();
      const sets = completedSets.map((set) => {
        const key = set.exerciseName.trim().toLocaleLowerCase("es");
        const setNumber = (setsByExercise.get(key) || 0) + 1;
        setsByExercise.set(key, setNumber);
        return {
          exerciseName: set.exerciseName,
          weightKg: Number(set.kg),
          repetitions: Number(set.reps),
          setNumber,
        };
      });
      await api.post(`/cuenta/rutinas/${routine.id}/entreno`, {
        sets,
        durationSeconds: summaryDuration,
        comment: comment.trim() || undefined,
      });
      localStorage.removeItem(storageKey);
      onFinish();
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos guardar el entreno. Tu borrador sigue acá, intentá nuevamente.");
      setSaving(false);
    }
  }

  function discard() {
    const elapsed = formatTimer((Date.now() - session.startedAt) / 1000);
    setConfirmDialog({
      title: "¿Descartar este entreno?",
      description: "Se eliminarán todas las series, notas y pesos cargados en este borrador. No se guardará nada en tu historial y esta acción no se puede deshacer.",
      details: [
        completedSets.length > 0
          ? `${completedSets.length} ${completedSets.length === 1 ? "serie completada" : "series completadas"}`
          : "Sin series completadas",
        volume > 0 ? `${volume.toLocaleString("es-AR")} kg de volumen` : null,
        `Duración: ${elapsed}`,
      ].filter(Boolean),
      confirmLabel: "Descartar entreno",
      cancelLabel: "Seguir entrenando",
      onConfirm: () => {
        localStorage.removeItem(storageKey);
        setConfirmDialog(null);
        onExit(false);
      },
    });
  }

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-ink text-cream animate-fade-in">
      <header className="sticky top-0 z-30 border-b border-ink-line bg-ink/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button onClick={() => onExit(true)} className="flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-bold text-cream-muted hover:text-coral"><Icon name="chevron-down" /> Minimizar</button>
          <span className="hidden font-display text-2xl sm:block">Entreno</span>
          <button onClick={openSummary} disabled={saving} className="btn-primary !min-h-10 !px-5 !py-2">{saving ? "Guardando…" : "Terminar"}</button>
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

        {error && !summaryOpen && <p role="alert" className="mt-4 rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{error}</p>}

        <div className="mt-5 space-y-4">
          {session.exercises.map((exercise, exerciseIndex) => {
            const restRemaining = exercise.restEndsAt ? Math.max(0, Math.ceil((exercise.restEndsAt - now) / 1000)) : 0;
            const restSeconds = Number(exercise.restSeconds) || restPreference;
            const restOptions = [...new Set([...REST_OPTIONS, restSeconds])].sort((a, b) => a - b);
            const techniqueUrl = exercise.videoUrl || exerciseVideoMap.get(String(exercise.name || "").trim().toLocaleLowerCase("es")) || null;
            return (
              <section key={exercise.id} className="card animate-card-in overflow-hidden shadow-none" style={{ animationDelay: `${Math.min(exerciseIndex, 8) * 55}ms` }}>
                <div className="flex items-center justify-between gap-3 border-b border-ink-line p-4">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <p className="font-subtitle text-sm font-bold text-coral sm:text-base">{exercise.name}</p>
                    {techniqueUrl && (
                      <button
                        type="button"
                        onClick={() => setTechniqueVideo({ title: exercise.name, videoUrl: techniqueUrl })}
                        className="rounded-full bg-coral/10 px-2.5 py-1 text-[11px] font-bold text-coral transition-colors hover:bg-coral/20"
                      >
                        Ver técnica
                      </button>
                    )}
                  </div>
                  <button onClick={() => removeExercise(exercise.id)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-cream-muted hover:bg-coral/10 hover:text-coral" aria-label={`Quitar ${exercise.name}`}>×</button>
                </div>
                <div className="flex flex-wrap items-center gap-2 px-3 pt-3">
                  <button onClick={() => toggleRest(exercise.id)} className={`rounded-full px-3 py-2 text-xs font-bold ${restRemaining ? "bg-coral text-white" : exercise.restEnded ? "bg-moss text-white" : "bg-coral/10 text-coral"}`}>
                    <Icon name="clock" size={14} className="mr-1 inline" /> {restRemaining ? `Descanso: ${formatTimer(restRemaining)}` : exercise.restEnded ? "¡Descanso terminado!" : "Descanso"}
                  </button>
                  <label className="flex items-center gap-1.5 rounded-full bg-ink-raised px-2 py-1 text-[11px] font-bold text-cream-muted">
                    <span className="sr-only">Duración del descanso para {exercise.name}</span>
                    <select
                      aria-label={`Duración del descanso para ${exercise.name}`}
                      className="rounded-full bg-transparent py-1 text-[11px] font-bold text-cream outline-none"
                      value={restSeconds}
                      onChange={(event) => changeRest(exercise.id, event.target.value)}
                    >
                      {restOptions.map((seconds) => (
                        <option key={seconds} value={seconds} className="text-ink">{formatTimer(seconds)}</option>
                      ))}
                    </select>
                  </label>
                  <button onClick={() => updateExercise(exercise.id, (current) => ({ ...current, showNote: !current.showNote }))} className="rounded-full bg-ink-raised px-3 py-2 text-xs font-bold text-cream-muted"><Icon name="clipboard" size={14} className="mr-1 inline" /> Nota</button>
                </div>
                {exercise.restEnded && !restRemaining && (
                  <p className="mx-3 mt-2 rounded-xl bg-moss/10 px-3 py-2 text-xs font-semibold text-moss animate-fade-in">Descanso listo, ¡seguí con la próxima serie!</p>
                )}
                {exercise.showNote && <textarea className="input mx-3 mt-3 !w-[calc(100%-1.5rem)]" rows={2} placeholder="Notas del ejercicio…" value={exercise.note} onChange={(event) => updateExercise(exercise.id, (current) => ({ ...current, note: event.target.value }))} />}

                <div className="mt-3 px-2 pb-3">
                  <div className="grid grid-cols-[22px_1fr_54px_46px_32px_28px] items-center gap-1 px-1 py-2 text-[9px] font-bold uppercase tracking-wide text-cream-muted sm:grid-cols-[35px_1fr_90px_75px_40px_36px] sm:gap-1.5">
                    <span>Serie</span><span>Anterior</span><span>KG</span><span>Reps</span><span /><span />
                  </div>
                  {exercise.sets.map((set, index) => (
                    <div key={set.id} className={`grid grid-cols-[22px_1fr_54px_46px_32px_28px] items-center gap-1 rounded-xl px-1 py-2 transition-colors duration-300 sm:grid-cols-[35px_1fr_90px_75px_40px_36px] sm:gap-1.5 ${set.done ? "bg-moss/5" : ""}`}>
                      <span className="text-center text-xs font-bold">{index + 1}</span>
                      <span className="truncate text-[10px] text-cream-muted sm:text-xs">{set.previous}</span>
                      <input type="number" min="0" max="500" step="0.5" aria-label={`Kilos serie ${index + 1}`} className="w-full rounded-lg border border-ink-line bg-white/70 px-1.5 py-2 text-center text-xs font-bold outline-none focus:border-coral" value={set.kg} onChange={(event) => updateSet(exercise.id, set.id, "kg", event.target.value)} />
                      <input type="number" min="1" max="1000" step="1" aria-label={`Repeticiones serie ${index + 1}`} className="w-full rounded-lg border border-ink-line bg-white/70 px-1.5 py-2 text-center text-xs font-bold outline-none focus:border-coral" value={set.reps} onChange={(event) => updateSet(exercise.id, set.id, "reps", event.target.value)} />
                      <button onClick={() => toggleSet(exercise.id, set.id)} className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-all duration-200 active:scale-90 ${set.done ? "border-moss bg-moss text-white" : "border-ink-line text-cream-muted hover:border-coral hover:text-coral"}`} aria-label={set.done ? `Desmarcar serie ${index + 1}` : `Completar serie ${index + 1}`}><Icon name="check" size={16} /></button>
                      <button onClick={() => removeSet(exercise.id, set.id)} className="flex h-8 w-7 items-center justify-center rounded-xl text-cream-muted hover:bg-coral/10 hover:text-coral" aria-label={`Eliminar serie ${index + 1}`}><Icon name="trash" size={15} /></button>
                    </div>
                  ))}
                  {exercise.sets.length === 0 && <p className="px-2 py-3 text-center text-xs text-cream-muted">Sin series. Agregá una para continuar.</p>}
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

      {summaryOpen && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-ink/85 p-3 backdrop-blur-sm sm:items-center sm:p-6 animate-fade-in" role="dialog" aria-modal="true" aria-labelledby="workout-summary-title">
          <div className="w-full max-w-lg rounded-[26px] border border-ink-line bg-ink-surface p-5 text-cream shadow-float animate-pop-in sm:p-7">
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-moss/15 text-moss"><Icon name="check" size={28} /></span>
              <p className="mt-4 text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Entrenamiento terminado</p>
              <h2 id="workout-summary-title" className="mt-1 font-display text-3xl font-extrabold">¡Lo lograste!</h2>
              <p className="mt-2 text-sm text-cream-muted">Completaste {routine.title}. Este es tu resumen de hoy:</p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-2xl bg-ink p-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wide text-cream-muted">Duración</p>
                <p className="mt-1 font-display text-xl font-extrabold text-coral">{formatTimer(summaryDuration)}</p>
              </div>
              <div className="rounded-2xl bg-ink p-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wide text-cream-muted">Volumen</p>
                <p className="mt-1 font-display text-xl font-extrabold">{volume.toLocaleString("es-AR")} kg</p>
              </div>
              <div className="rounded-2xl bg-ink p-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wide text-cream-muted">Series</p>
                <p className="mt-1 font-display text-xl font-extrabold">{completedSets.length}</p>
              </div>
              <div className="rounded-2xl bg-ink p-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wide text-cream-muted">Ejercicios</p>
                <p className="mt-1 font-display text-xl font-extrabold">{completedExerciseCount}</p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-coral/25 bg-coral/10 p-4">
              <p className="text-xs font-extrabold uppercase tracking-wide text-coral">Tu esfuerzo en perspectiva</p>
              <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row">
                <div className="flex h-24 w-36 shrink-0 items-center justify-center rounded-2xl border border-ink-line bg-ink-surface p-2">
                  <WeightIllustration type={volumeAnalogy.type} alt={volumeAnalogy.alt} className="h-full w-full" />
                </div>
                <p className="text-center font-display text-xl font-bold leading-snug text-cream sm:text-left">{volumeAnalogy.text}</p>
              </div>
            </div>

            <div className="mt-5">
              <label className="label" htmlFor="workout-comment">¿Cómo te sentiste? Dejá un comentario de tu rendimiento (opcional)</label>
              <textarea
                id="workout-comment"
                className="input"
                rows={3}
                maxLength={1000}
                placeholder="Ej: Me costó el último ejercicio, pero subí 2 kg en sentadilla."
                value={comment}
                onChange={(event) => setComment(event.target.value)}
              />
              <p className="mt-1 text-right text-[11px] text-cream-muted">{comment.length}/1000</p>
            </div>

            {error && <p role="alert" className="mt-3 rounded-2xl bg-coral/10 p-3 text-sm font-semibold text-coral-dim">{error}</p>}

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <button onClick={finishWorkout} disabled={saving} className="btn-primary flex-1">{saving ? "Guardando…" : "Guardar entrenamiento"}</button>
              <button onClick={() => { setSummaryOpen(false); setError(""); }} disabled={saving} className="btn-secondary shrink-0">Volver</button>
            </div>
          </div>
        </div>
      )}

      {techniqueVideo && (
        <ExerciseVideoModal
          title={techniqueVideo.title}
          videoUrl={techniqueVideo.videoUrl}
          onClose={() => setTechniqueVideo(null)}
        />
      )}

      {confirmDialog && (
        <ConfirmDialog
          title={confirmDialog.title}
          description={confirmDialog.description}
          details={confirmDialog.details}
          confirmLabel={confirmDialog.confirmLabel}
          cancelLabel={confirmDialog.cancelLabel}
          onConfirm={confirmDialog.onConfirm}
          onCancel={closeConfirmDialog}
        />
      )}
    </div>
  );
}
