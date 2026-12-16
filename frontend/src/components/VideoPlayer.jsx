import { useEffect, useRef, useState } from "react";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export default function VideoPlayer({ src, poster, onEnded, autoPlay = false, controls = true, children }) {
  const videoRef = useRef(null);
  const wakeLockRef = useRef(null);
  const [rate, setRate] = useState(1);
  const showVideo = children === undefined;

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = rate;
  }, [rate, src]);

  async function requestWakeLock() {
    if (!("wakeLock" in navigator)) return;
    try {
      wakeLockRef.current = await navigator.wakeLock.request("screen");
    } catch {
      // Algunos navegadores rechazan Wake Lock; el video sigue funcionando.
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
      <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-[24px] border border-cocoa/10 bg-cocoa shadow-soft">
        {showVideo ? (
          <video
            ref={videoRef}
            src={src}
            poster={poster}
            controls={controls}
            autoPlay={autoPlay}
            playsInline
            onPlay={requestWakeLock}
            onPause={releaseWakeLock}
            onEnded={() => {
              releaseWakeLock();
              onEnded?.();
            }}
            className="h-full w-full object-contain"
          />
        ) : (
          <>
            {poster && <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />}
            <div className="absolute inset-0 bg-gradient-to-t from-cocoa/90 via-cocoa/30 to-transparent" />
            <div className="relative z-10 flex w-full items-center justify-center p-5 text-white">{children}</div>
          </>
        )}
      </div>

      {showVideo && (
        <div className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-1">
          <span className="mr-1 shrink-0 text-xs font-semibold text-cream-muted">Velocidad</span>
          {SPEEDS.map((speed) => (
            <button
              key={speed}
              onClick={() => setRate(speed)}
              aria-pressed={rate === speed}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                rate === speed ? "border-coral bg-coral/10 text-coral" : "border-ink-line bg-ink-surface text-cream-muted"
              }`}
            >
              {speed}x
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
