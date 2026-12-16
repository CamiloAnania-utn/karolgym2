import Logo from "./Logo";
import { HERO_IMAGE } from "../utils/images";

export default function AuthShell({ eyebrow, title, subtitle, children }) {
  return (
    <div className="section grid max-w-6xl gap-8 py-8 sm:py-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
      <div className="relative hidden min-h-[650px] overflow-hidden rounded-[34px] bg-cocoa lg:block">
        <img src={HERO_IMAGE} alt="Entrenamiento KAROLGYM" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-cocoa via-cocoa/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-10 text-white">
          <Logo light />
          <p className="mt-8 max-w-sm font-display text-4xl font-semibold leading-tight">Un espacio para volver a vos.</p>
          <p className="mt-4 text-sm text-white/70">Entrená, registrá tu progreso y celebrá cada paso.</p>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">{eyebrow}</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-cream-muted">{subtitle}</p>
        <div className="card mt-7 p-5 sm:p-7">{children}</div>
      </div>
    </div>
  );
}
