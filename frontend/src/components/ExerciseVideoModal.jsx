import { useEffect } from "react";
import { getYouTubeEmbedUrl, getYouTubeWatchUrl } from "../utils/youtube";

// Reproduce un YouTube Short (vertical) en un modal/hoja inferior sin salir de la app.
// Al cerrarse se desmonta el iframe, por lo que el audio se corta solo.
export default function ExerciseVideoModal({ title, videoUrl, onClose }) {
  const embedUrl = getYouTubeEmbedUrl(videoUrl);
  const watchUrl = getYouTubeWatchUrl(videoUrl);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!embedUrl) return null;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end justify-center bg-ink/85 p-0 backdrop-blur-sm animate-fade-in sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Técnica de ${title}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-[420px] overflow-hidden rounded-t-[26px] border border-ink-line bg-ink-surface shadow-float animate-slide-up sm:rounded-[26px]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-ink-line px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-coral">Técnica del ejercicio</p>
            <p className="truncate font-display text-lg font-bold">{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink-raised text-cream-muted transition-colors hover:bg-coral/10 hover:text-coral"
            aria-label="Cerrar video"
            autoFocus
          >
            <span aria-hidden="true" className="text-xl leading-none">×</span>
          </button>
        </div>

        <div className="bg-black">
          <div className="mx-auto aspect-[9/16] max-h-[70vh] w-full">
            <iframe
              key={embedUrl}
              src={embedUrl}
              title={`Técnica de ${title}`}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <p className="text-[11px] leading-snug text-cream-muted">Mirá la técnica y volvé al entreno cuando quieras.</p>
          {watchUrl && (
            <a
              href={watchUrl}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 rounded-full border border-ink-line px-3 py-1.5 text-[11px] font-bold text-cream-muted transition-colors hover:border-coral/40 hover:text-coral"
            >
              Abrir en YouTube
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
