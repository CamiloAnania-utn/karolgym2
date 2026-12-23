import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/client";
import VideoPlayer from "../components/VideoPlayer";
import WorkoutSession from "../components/WorkoutSession";
import ExerciseVideoModal from "../components/ExerciseVideoModal";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";
import PageLoader from "../components/PageLoader";
import { getPackImage } from "../utils/images";

const DETAILS = [
  { key: "durationMinutes", label: "Duración", icon: "clock", suffix: " min" },
  { key: "equipment", label: "Elementos", icon: "dumbbell" },
  { key: "level", label: "Nivel", icon: "user" },
  { key: "objective", label: "Objetivo", icon: "sparkles" },
];

export default function RoutineDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [routine, setRoutine] = useState(null);
  const [error, setError] = useState(null);
  const [started, setStarted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [techniqueVideo, setTechniqueVideo] = useState(null);

  useEffect(() => {
    api.get(`/packs/routines/${id}`)
      .then((res) => setRoutine(res.data.routine))
      .catch((err) => setError(err.response?.data?.error || "No se pudo cargar la rutina"));
  }, [id]);

  useEffect(() => {
    if (!routine || !user) return;
    setHasDraft(Boolean(localStorage.getItem(`karolgym_workout_${user.id}_${routine.id}`)));
  }, [routine, user]);

  async function markComplete() {
    setCompleting(true);
    setError(null);
    try {
      await api.post("/cuenta/historial", { routineId: id });
      setCompleted(true);
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos guardar el entrenamiento. Probá de nuevo.");
    } finally {
      setCompleting(false);
    }
  }

  if (error && !routine) {
    return (
      <div className="section py-20 text-center">
        <p className="text-cream-muted">{error}</p>
        <Link to="/packs" className="btn-secondary mt-6 inline-flex">Ver packs</Link>
      </div>
    );
  }
  if (!routine) return <div className="section"><PageLoader label="Cargando rutina..." /></div>;

  const poster = getPackImage(routine.subPack.pack);

  if (started) {
    return (
      <WorkoutSession
        key={routine.id}
        routine={routine}
        onExit={(draftExists) => {
          setHasDraft(draftExists);
          setStarted(false);
        }}
        onFinish={() => {
          localStorage.removeItem(`karolgym_workout_${user.id}_${routine.id}`);
          setHasDraft(false);
          setStarted(false);
          setCompleted(true);
        }}
      />
    );
  }

  return (
    <div className="section max-w-4xl py-6 sm:py-10">
      <Link to={`/sub-packs/${routine.subPack.id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-cream-muted hover:text-coral">
        <Icon name="arrow-left" size={17} /> {routine.subPack.pack.name} · {routine.subPack.name}
      </Link>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-coral">Tu entrenamiento de hoy</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold sm:text-5xl">{routine.title}</h1>
        </div>
        {routine.durationMinutes && <span className="badge border-ink-line bg-ink-surface text-cream-muted"><Icon name="clock" size={14} /> {routine.durationMinutes} min</span>}
      </div>

      <VideoPlayer src={routine.videoUrl} poster={poster} autoPlay>
        {started ? undefined : (
          <div className="text-center">
            <button onClick={() => setStarted(true)} className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-coral text-white shadow-float transition-transform hover:scale-105" aria-label="Comenzar entrenamiento">
              <Icon name="play" size={34} />
            </button>
            <p className="mt-4 font-display text-lg font-bold">{hasDraft ? "Continuar entrenamiento" : "Comenzar entrenamiento"}</p>
            <p className="mt-1 text-xs text-white/70">Buscá un lugar cómodo y hacelo a tu ritmo.</p>
          </div>
        )}
      </VideoPlayer>

      {routine.exercises?.length > 0 && (
        <section className="mt-7">
          <h2 className="font-display text-xl font-extrabold">Ejercicios de hoy</h2>
          <p className="mt-1 text-sm text-cream-muted">Ya están cargados en tu entreno con la cantidad de series de cada uno.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {routine.exercises.map((exercise, index) => (
              <div key={`${exercise.name}-${index}`} className="card animate-card-in flex items-center justify-between gap-3 p-3 shadow-none" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-coral/10 text-xs font-bold text-coral">{index + 1}</span>
                  <p className="truncate text-sm font-semibold">{exercise.name}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {exercise.videoUrl && (
                    <button
                      type="button"
                      onClick={() => setTechniqueVideo({ title: exercise.name, videoUrl: exercise.videoUrl })}
                      className="rounded-full bg-coral/10 px-2.5 py-1.5 text-[11px] font-bold text-coral transition-colors hover:bg-coral/20"
                    >
                      Ver técnica
                    </button>
                  )}
                  <span className="badge shrink-0 border-ink-line bg-ink-surface text-cream-muted">{exercise.sets} series</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {routine.description && (
        <section className="mt-8">
          <h2 className="font-display text-xl font-extrabold">Sobre esta rutina</h2>
          <p className="mt-3 text-sm leading-7 text-cream-muted sm:text-base">{routine.description}</p>
        </section>
      )}

      <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {DETAILS.filter((detail) => routine[detail.key]).map((detail) => (
          <div key={detail.key} className="card min-w-0 p-4 shadow-none">
            <Icon name={detail.icon} size={19} className="mb-3 text-coral" />
            <dt className="text-[10px] font-bold uppercase tracking-wide text-cream-muted">{detail.label}</dt>
            <dd className="mt-1 break-words font-display text-sm font-bold">{routine[detail.key]}{detail.suffix || ""}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8">
        {completed ? (
          <div className="card border-moss/25 bg-moss/5 p-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-moss/10 text-moss"><Icon name="check" size={24} /></span>
            <p className="mt-3 font-display text-xl font-bold text-moss">¡Entrenamiento completado!</p>
            <p className="mt-1 text-sm text-cream-muted">Tu avance ya quedó guardado en el historial.</p>
            <Link to="/cuenta/checks" className="btn-secondary mt-5">Compartir un check</Link>
          </div>
        ) : (
          <>
            {error && <p className="mb-3 text-center text-sm text-coral">{error}</p>}
            <button onClick={markComplete} disabled={completing} className="btn-primary w-full">
              <Icon name="check" size={19} /> {completing ? "Guardando..." : "Marcar como completado"}
            </button>
          </>
        )}
      </div>

      {techniqueVideo && (
        <ExerciseVideoModal
          title={techniqueVideo.title}
          videoUrl={techniqueVideo.videoUrl}
          onClose={() => setTechniqueVideo(null)}
        />
      )}
    </div>
  );
}
