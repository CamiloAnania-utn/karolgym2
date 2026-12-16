import { Link } from "react-router-dom";
import Icon from "./Icon";

export default function RoutineRow({ routine, locked }) {
  const isPreview = !!routine.isPreview;
  const isLocked = locked && !isPreview;

  return (
    <Link
      to={isLocked ? "#" : `/rutinas/${routine.id}`}
      onClick={(event) => isLocked && event.preventDefault()}
      aria-disabled={isLocked}
      className={`card flex items-center gap-3 p-4 transition-all ${
        isLocked ? "cursor-not-allowed opacity-60" : "group hover:border-coral/30 hover:shadow-soft"
      }`}
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${isLocked ? "bg-ink-raised text-cream-muted" : "bg-coral/10 text-coral"}`}>
        <Icon name={isLocked ? "lock" : "play"} size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-display text-base font-bold">{routine.title}</h3>
        <p className="mt-1 truncate text-xs text-cream-muted">
          {routine.durationMinutes ? `${routine.durationMinutes} min` : "Rutina en video"}
          {routine.equipment ? ` · ${routine.equipment}` : ""}
        </p>
        {isPreview && <span className="mt-2 inline-flex text-[10px] font-extrabold uppercase tracking-wide text-coral">Vista previa gratis</span>}
      </div>
      {!isLocked && <Icon name="chevron-right" size={18} className="shrink-0 text-cream-muted transition-transform group-hover:translate-x-0.5 group-hover:text-coral" />}
    </Link>
  );
}
