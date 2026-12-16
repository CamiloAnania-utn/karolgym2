const LABELS = { inicial: "Inicial", intermedio: "Intermedio", avanzado: "Avanzado" };

export default function LevelBadge({ level }) {
  if (!level) return null;
  return (
    <span className="badge border-coral/15 bg-coral/5 text-coral">
      {LABELS[level] || level}
    </span>
  );
}
