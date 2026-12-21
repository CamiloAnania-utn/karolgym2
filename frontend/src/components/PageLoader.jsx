export default function PageLoader({ label = "Cargando..." }) {
  return (
    <div
      className="flex min-h-[54svh] w-full flex-col items-center justify-center gap-4 py-16 text-center animate-fade-in"
      role="status"
      aria-live="polite"
    >
      <span
        className="h-9 w-9 animate-spin rounded-full border-[3px] border-ink-line border-t-coral"
        aria-hidden="true"
      />
      <p className="text-sm font-semibold text-cream-muted">{label}</p>
    </div>
  );
}
