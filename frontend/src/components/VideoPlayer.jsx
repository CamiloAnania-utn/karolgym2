import { useEffect, useRef, useState } from "react";

// Reproductor de video compartido (rutinas y contenido gratuito).
// Extrae el markup del contenedor (aspect-video bg-ink-surface...) + <video> que
// antes estaba duplicado en RoutineDetailPage y FreeContentDetailPage.
// Si se pasan children, se renderizan dentro del contenedor en lugar del video
// (para estados como el gate de login o el boton "Comenzar").
// Incluye Wake Lock (pantalla no se apaga) y selector de velocidad de reproduccion.
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export default function VideoPlayer({ src, poster, onEnded, autoPlay = false, controls = true, children }) {
  const videoRef = useRef(null);
  const wakeLockRef = useRef(null);
  const [rate, setRate] = useState(1);
  const showVideo = children === undefined;

  // Mantener playbackRate sincronizado con el selector.
  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = rate;
  }, [rate, src]);

  // Wake Lock: pedir al empezar a reproducir, liberar al pausar/terminar/desmontar.
  // Feature-detect + try/catch: navegadores sin soporte o rechazos (pestaña sin foco)
  // nunca deben romper la reproduccion del video.
  async function requestWakeLock() {
    if (!("wakeLock" in navigator)) return;
    try {
      wakeLockRef.current = await navigator.wakeLock.request("screen");
    } catch {
      // ignorado a proposit
    }
  }

  function releaseWakeLock() {
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  }

  useEffect(() => releaseWakeLock, []);

  return (
    <div className="mt-6">
      <div className="aspect-video bg-ink-surface border border-ink-line flex items-center justify-center">
        {showVideo ? (
          <video
            ref={videoRef}
            src={src}
            poster={poster}
            controls={controls}
            autoPlay={autoPlay}
            onPlay={requestWakeLock}
            onPause={releaseWakeLock}
            onEnded={() => {
              releaseWakeLock();
              onEnded?.();
            }}
            className="w-full h-full"
          />
        ) : (
          children
        )}
      </div>

      {showVideo && (
        <div className="flex items-center gap-1.5 mt-3">
          <span className="text-xs text-cream-muted mr-1">Velocidad</span>
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => setRate(s)}
              className={`px-2.5 py-1 text-xs font-semibold border border-ink-line bg-ink-surface transition-colors ${
                rate === s ? "text-coral border-coral" : "text-cream-muted hover:text-cream"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
