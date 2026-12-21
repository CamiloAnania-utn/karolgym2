import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import PackCard from "../components/PackCard";
import FreeContentCard from "../components/FreeContentCard";
import Icon from "../components/Icon";
import { HERO_IMAGE, PERSONALIZED_IMAGE } from "../utils/images";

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

  useEffect(() => {
    const elements = document.querySelectorAll("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -4% 0px" }
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [packs, freeContent, nextRoutine]);

  return (
    <div>
      <section className="relative flex min-h-[max(460px,calc(100svh-72px))] w-full flex-col justify-end overflow-hidden bg-cocoa" aria-labelledby="home-hero-title">
        <img
          src={HERO_IMAGE}
          alt="Persona entrenando al aire libre"
          className="home-hero-image absolute inset-0 h-full w-full object-cover object-center"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-cocoa/95 via-cocoa/25 to-cocoa/45" />
        <div className="pointer-events-none absolute -right-16 top-16 h-56 w-56 rounded-full bg-peach/20 blur-3xl" />

        <p className="hero-copy pointer-events-none absolute inset-x-5 top-7 z-10 text-center font-signature text-3xl text-white/90 sm:top-10 sm:text-4xl">
          Entrená · Movete · Sentite bien
        </p>

        <div className="hero-copy relative z-10 px-5 pb-28 text-center text-white sm:px-10 sm:pb-16">
          <h1 id="home-hero-title" className="mx-auto max-w-5xl font-display text-5xl leading-[0.95] sm:text-7xl lg:text-8xl">
            Tu mejor versión también se entrena.
          </h1>
          <Link to="/packs" className="mt-6 inline-flex items-center gap-2 rounded-full bg-coral px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-coral-dim active:scale-[0.98]">
            Empezar hoy <Icon name="arrow-right" size={18} />
          </Link>
        </div>
      </section>

      {nextRoutine && (
        <section className="section pt-8 sm:pt-10" data-reveal>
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
        <section className="section py-14 sm:py-20" data-reveal>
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
        <section className="bg-ink-surface py-14 sm:py-20" data-reveal>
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

      <section
        className="relative -mb-[calc(7.5rem+env(safe-area-inset-bottom))] flex min-h-[max(460px,calc(100svh-72px))] w-full items-center overflow-hidden bg-cocoa md:mb-0"
        data-reveal
        aria-labelledby="personalizados-cta-title"
      >
        <img
          src={PERSONALIZED_IMAGE}
          alt="Entrenadora personal guiando a una alumna durante su entrenamiento"
          className="absolute inset-0 h-full w-full object-cover object-[62%_center] sm:object-[center_20%]"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-cocoa/95 via-cocoa/80 to-cocoa/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-cocoa/70 via-transparent to-transparent" />
        <div className="section relative pb-16 text-white md:pb-0">
          <div className="max-w-xl">
            <h2 id="personalizados-cta-title" className="font-display text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              Potenciá tus habilidades con entrenamientos personalizados
            </h2>
            <p className="mt-4 font-signature text-3xl text-white/95 sm:text-4xl">¿Qué estás esperando?</p>
            <Link to="/personalizados" className="btn-primary mt-6">Conocer planes 1:1 <Icon name="arrow-right" size={17} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
}
