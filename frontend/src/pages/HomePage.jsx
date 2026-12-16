import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import PackCard from "../components/PackCard";
import FreeContentCard from "../components/FreeContentCard";
import Icon from "../components/Icon";
import { HERO_IMAGE } from "../utils/images";

const SHORTCUTS = [
  { to: "/gratis", icon: "video", title: "Contenido gratis", text: "Explorá y empezá" },
  { to: "/packs", icon: "dumbbell", title: "Packs de entrenamiento", text: "Elegí tu versión" },
  { to: "/personalizados", icon: "sparkles", title: "Personalizados 1:1", text: "Tu plan, a medida" },
];

export default function HomePage() {
  const { user } = useAuth();
  const [packs, setPacks] = useState([]);
  const [freeContent, setFreeContent] = useState([]);
  const [nextRoutine, setNextRoutine] = useState(null);

  useEffect(() => {
    api.get("/packs").then((res) => setPacks(res.data.packs.slice(0, 3))).catch(() => {});
    api.get("/contenido-gratis").then((res) => setFreeContent(res.data.items.slice(0, 4))).catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setNextRoutine(null);
      return;
    }
    api.get("/cuenta/siguiente-rutina").then((res) => setNextRoutine(res.data.routine)).catch(() => {});
  }, [user]);

  return (
    <div className="overflow-hidden">
      <section className="section pt-4 sm:pt-6">
        <div className="relative min-h-[510px] overflow-hidden rounded-b-[36px] rounded-t-[26px] bg-cocoa sm:min-h-[580px] sm:rounded-[38px]">
          <img src={HERO_IMAGE} alt="Mujer entrenando al aire libre" className="absolute inset-0 h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-t from-cocoa via-cocoa/30 to-cocoa/5" />
          <div className="absolute -right-16 top-16 h-56 w-56 rounded-full bg-peach/25 blur-3xl" />
          <div className="absolute inset-x-0 bottom-0 p-7 pb-16 text-white sm:p-12 sm:pb-20 lg:p-16">
            <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.28em] text-white/80">Entrená · Movete · Sentite bien</p>
            <h1 className="max-w-2xl font-display text-[42px] font-semibold leading-[1.02] sm:text-6xl lg:text-7xl">
              Tu mejor versión también se entrena.
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/80 sm:text-base">
              Un espacio para moverte a tu ritmo, con rutinas pensadas para vos y acompañamiento de verdad.
            </p>
            <Link to="/packs" className="mt-7 inline-flex items-center gap-2 rounded-full bg-coral px-6 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-coral-dim">
              Empezar hoy <Icon name="arrow-right" size={18} />
            </Link>
          </div>
        </div>

        <div className="relative z-10 mx-auto -mt-9 grid max-w-4xl grid-cols-3 gap-2 px-2 sm:-mt-12 sm:gap-4 sm:px-6">
          {SHORTCUTS.map((item) => (
            <Link key={item.to} to={item.to} className="card flex min-h-[132px] flex-col items-center justify-center p-3 text-center transition-all hover:-translate-y-1 hover:shadow-soft sm:min-h-[150px] sm:p-5">
              <span className="icon-chip mb-3 bg-[#F8E4D4]"><Icon name={item.icon} size={22} /></span>
              <span className="font-display text-xs font-bold leading-tight sm:text-base">{item.title}</span>
              <span className="mt-1 hidden text-xs text-cream-muted sm:block">{item.text}</span>
            </Link>
          ))}
        </div>
      </section>

      {nextRoutine && (
        <section className="section pt-10">
          <div className="card flex flex-col gap-5 overflow-hidden bg-[#F4E4D5] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-center gap-4">
              <span className="icon-chip h-14 w-14 rounded-full bg-coral text-white"><Icon name="play" size={23} /></span>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-coral">Seguí donde dejaste</p>
                <h2 className="mt-1 font-display text-xl font-bold">{nextRoutine.title}</h2>
                {nextRoutine.durationMinutes && <p className="mt-1 text-xs text-cream-muted">{nextRoutine.durationMinutes} min · Tu próximo entrenamiento</p>}
              </div>
            </div>
            <Link to={`/rutinas/${nextRoutine.id}`} className="btn-primary shrink-0">Continuar <Icon name="arrow-right" size={17} /></Link>
          </div>
        </section>
      )}

      {freeContent.length > 0 && (
        <section className="section py-14 sm:py-20">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Para conocer cómo entrenamos</p>
              <h2 className="font-display text-3xl font-extrabold">Empezá sin pagar nada</h2>
            </div>
            <Link to="/gratis" className="hidden items-center gap-1 text-sm font-bold text-coral sm:flex">Ver todo <Icon name="arrow-right" size={16} /></Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {freeContent.map((item) => <FreeContentCard key={item.id} item={item} />)}
          </div>
          <Link to="/gratis" className="btn-secondary mt-6 w-full sm:hidden">Ver todo el contenido</Link>
        </section>
      )}

      {packs.length > 0 && (
        <section className="bg-ink-surface py-14 sm:py-20">
          <div className="section">
            <div className="mb-7 flex items-end justify-between gap-4">
              <div>
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Encontrá tu ritmo</p>
                <h2 className="font-display text-3xl font-extrabold">Packs de entrenamiento</h2>
                <p className="mt-2 text-sm text-cream-muted">Cada versión se adapta a tu nivel y disponibilidad.</p>
              </div>
              <Link to="/packs" className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-coral/10 text-coral sm:flex"><Icon name="arrow-right" /></Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {packs.map((pack, index) => <PackCard key={pack.id} pack={pack} index={index} />)}
            </div>
            <Link to="/packs" className="btn-secondary mt-7 w-full sm:hidden">Explorar todos los packs</Link>
          </div>
        </section>
      )}

      <section className="section py-14 sm:py-20">
        <div className="relative overflow-hidden rounded-[30px] bg-[#F2C6A7] p-7 sm:p-12">
          <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full border-[35px] border-white/20" />
          <div className="relative max-w-xl">
            <span className="icon-chip mb-5 bg-white/45"><Icon name="sparkles" /></span>
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">Tu cuerpo no es un molde.<br />Tu plan tampoco.</h2>
            <p className="mt-4 text-sm leading-relaxed text-cocoa/70">Contanos tu objetivo y tu disponibilidad. Diseñamos un plan personalizado para acompañarte de cerca.</p>
            <Link to="/personalizados" className="btn-primary mt-6">Conocer planes 1:1 <Icon name="arrow-right" size={17} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
