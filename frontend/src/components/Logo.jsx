export default function Logo({ className = "", light = false }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className={`flex h-9 w-9 items-center justify-center rounded-full border ${light ? "border-white/40 text-white" : "border-coral/30 text-coral"}`}>
        <span className="font-display text-lg font-medium italic">K</span>
      </span>
      <span className={`font-display text-sm font-bold tracking-[0.24em] ${light ? "text-white" : "text-cream"}`}>
        KAROLGYM
      </span>
    </span>
  );
}
