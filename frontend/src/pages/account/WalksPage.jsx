import { useEffect, useRef, useState } from "react";
import api from "../../api/client";
import Icon from "../../components/Icon";
import { WALK_IMAGE } from "../../utils/images";

export default function WalksPage() {
  const [walks, setWalks] = useState([]);
  const [active, setActive] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    api.get("/caminatas").then((res) => setWalks(res.data.walks)).catch(() => {});
  }, []);

  useEffect(() => {
    if (active?.status === "en_curso") timerRef.current = setInterval(() => setElapsed((value) => value + 1), 1000);
    else clearInterval(timerRef.current);
    return () => clearInterval(timerRef.current);
  }, [active]);

  async function startWalk() {
    const res = await api.post("/caminatas", {});
    setActive(res.data.walk);
    setElapsed(0);
  }

  async function pauseResume() {
    const nextStatus = active.status === "en_curso" ? "pausada" : "en_curso";
    const res = await api.put(`/caminatas/${active.id}`, { status: nextStatus, durationSeconds: elapsed });
    setActive(res.data.walk);
  }

  async function finish() {
    const steps = Math.round(elapsed * 1.6);
    const distanceKm = +(steps * 0.0007).toFixed(2);
    const res = await api.put(`/caminatas/${active.id}`, { status: "finalizada", durationSeconds: elapsed, steps, distanceKm });
    setWalks((current) => [res.data.walk, ...current]);
    setActive(null);
  }

  function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    return hours ? `${hours}:${minutes}:${secs}` : `${minutes}:${secs}`;
  }

  const estimatedSteps = Math.round(elapsed * 1.6);
  const estimatedDistance = (estimatedSteps * 0.0007).toFixed(2);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Salí, respirá, movete</p>
        <h1 className="mt-1 page-title">Caminatas</h1>
        <p className="mt-2 text-sm text-cream-muted">Registrá tu tiempo y llevá un historial de tus recorridos.</p>
      </header>

      <section className="relative min-h-[390px] overflow-hidden rounded-[30px] bg-cocoa text-white shadow-soft">
        <img src={WALK_IMAGE} alt="Caminata al aire libre" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-cocoa via-cocoa/45 to-cocoa/10" />
        <div className="relative flex min-h-[390px] flex-col items-center justify-center p-6 text-center">
          {!active ? (
            <>
              <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 backdrop-blur"><Icon name="walk" size={29} /></span>
              <h2 className="font-display text-3xl font-extrabold">Tu recorrido empieza con un paso</h2>
              <p className="mt-3 max-w-xs text-sm text-white/75">Iniciá el cronómetro cuando estés lista y disfrutá tu caminata.</p>
              <button onClick={startWalk} className="btn-primary mt-7 !bg-white !text-coral"><Icon name="walk" size={18} /> Comenzar caminata</button>
            </>
          ) : (
            <>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/75">{active.status === "en_curso" ? "Caminata en curso" : "Caminata pausada"}</p>
              <div className="my-6 flex h-48 w-48 flex-col items-center justify-center rounded-full border-[7px] border-white/35 bg-cocoa/20 backdrop-blur-sm">
                <p className="font-display text-5xl font-extrabold tabular-nums">{formatTime(elapsed)}</p>
                <p className="mt-2 text-xs text-white/70">tiempo transcurrido</p>
              </div>
              <div className="flex gap-8 text-sm">
                <p><strong className="block text-xl">{estimatedSteps.toLocaleString("es-AR")}</strong><span className="text-xs text-white/70">pasos estimados</span></p>
                <p><strong className="block text-xl">{estimatedDistance}</strong><span className="text-xs text-white/70">km estimados</span></p>
              </div>
              <div className="mt-7 flex gap-3">
                <button onClick={pauseResume} className="flex h-14 w-14 items-center justify-center rounded-full bg-coral text-white shadow-lg" aria-label={active.status === "en_curso" ? "Pausar" : "Continuar"}><Icon name={active.status === "en_curso" ? "pause" : "play"} size={23} /></button>
                <button onClick={finish} className="flex h-14 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-cocoa"><Icon name="stop" size={16} /> Finalizar</button>
              </div>
            </>
          )}
        </div>
      </section>
      <p className="-mt-4 text-center text-[11px] leading-relaxed text-cream-muted">Los pasos y la distancia son estimaciones basadas en el tiempo; no se utilizan GPS ni sensores.</p>

      <section>
        <h2 className="mb-4 font-display text-xl font-extrabold">Historial de caminatas</h2>
        <div className="space-y-3">
          {walks.map((walk) => (
            <div key={walk.id} className="card flex items-center gap-4 p-4 shadow-none">
              <span className="icon-chip"><Icon name="walk" /></span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold">{walk.steps?.toLocaleString("es-AR")} pasos · {walk.distanceKm} km</p>
                <p className="mt-1 text-xs text-cream-muted">{new Date(walk.startedAt).toLocaleDateString("es-AR")}</p>
              </div>
              <p className="text-xs font-bold text-cream-muted">{formatTime(walk.durationSeconds)}</p>
            </div>
          ))}
          {walks.length === 0 && <div className="card p-6 text-center text-sm text-cream-muted">Todavía no registraste caminatas.</div>}
        </div>
      </section>
    </div>
  );
}
