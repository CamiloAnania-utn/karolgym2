export default function Logo({ className = "", light = false }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <img
        src="/karolgym-logo.svg"
        alt=""
        width="40"
        height="40"
        className="h-10 w-10 shrink-0 rounded-xl"
      />
      <span className={`font-display text-sm font-bold tracking-[0.24em] ${light ? "text-white" : "text-cream"}`}>
        KAROLGYM
      </span>
    </span>
  );
}
