import { Link } from "react-router-dom";

export default function RoutineRow({ routine, locked }) {
  // isPreview = "Dia 1 gratis": el backend solo lo envia cuando el usuario no es
  // dueno del pack; se muestra sin candado y con badge de vista previa.
  const isPreview = !!routine.isPreview;
  const isLocked = locked && !isPreview;

  return (
    <Link
      to={isLocked ? "#" : `/rutinas/${routine.id}`}
      onClick={(e) => isLocked && e.preventDefault()}
      className={`card flex items-center justify-between gap-4 p-4 transition-colors ${
        isLocked ? "opacity-60 cursor-not-allowed" : "hover:border-coral/60"
      }`}
    >
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 shrink-0 flex items-center justify-center border border-ink-line text-coral font-display font-bold">
          {isLocked ? "🔒" : "▶"}
        </div>
        <div>
          <h4 className="font-display font-bold">{routine.title}</h4>
          <p className="text-xs text-cream-muted">
            {routine.durationMinutes ? `${routine.durationMinutes} min` : ""}
            {routine.equipment ? ` · ${routine.equipment}` : ""}
          </p>
        </div>
      </div>
      {isPreview && <span className="badge border-coral/40 text-coral shrink-0">Vista previa gratis</span>}
    </Link>
  );
}
