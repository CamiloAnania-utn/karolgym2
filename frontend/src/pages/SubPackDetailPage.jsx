import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import PriceTag from "../components/PriceTag";
import LevelBadge from "../components/LevelBadge";
import RoutineRow from "../components/RoutineRow";
import Icon from "../components/Icon";
import PageLoader from "../components/PageLoader";
import { getPackImage } from "../utils/images";
import { PAYMENTS_ENABLED } from "../config/flags";

export default function SubPackDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [subPack, setSubPack] = useState(null);
  const [owned, setOwned] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSubPack(null);
    api.get(`/packs/sub-packs/${id}`)
      .then((res) => {
        setSubPack(res.data.subPack);
        setOwned(res.data.owned);
      })
      .catch(() => setError("No pudimos cargar esta versión."));
  }, [id]);

  if (error) return <div className="section py-20 text-center text-cream-muted">{error}</div>;
  if (!subPack) return <div className="section"><PageLoader /></div>;

  const equipment = [...new Set(
    subPack.routines
      .flatMap((routine) => (routine.equipment || "").split(/[+,]/))
      .map((item) => item.trim())
      .filter(Boolean)
  )];

  const isPersonal = !!subPack.pack?.isPersonalized;
  const backTo = isPersonal ? "/cuenta/packs" : `/packs/${subPack.pack.slug}`;
  const backLabel = isPersonal ? "Volver a mis packs" : `Volver a ${subPack.pack.name}`;

  return (
    <div className="section max-w-4xl py-6 sm:py-10">
      <div className="relative h-[260px] overflow-hidden rounded-[28px] bg-cocoa sm:h-[340px]">
        <img src={getPackImage(subPack.pack)} alt={subPack.pack.name} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-cocoa/65 via-transparent to-cocoa/25" />
        <Link to={backTo} className="absolute left-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-cocoa shadow-sm backdrop-blur" aria-label={backLabel}>
          <Icon name="arrow-left" size={19} />
        </Link>
        <span className="absolute bottom-5 left-5 rounded-full bg-white/90 px-4 py-2 text-xs font-bold text-cocoa backdrop-blur">
          {isPersonal ? "Plan personalizado" : subPack.pack.name}
        </span>
      </div>

      <div className="px-1 pt-6">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={subPack.level} />
          <span className="badge border-ink-line bg-ink-surface text-cream-muted">{subPack.daysPerWeek} días por semana</span>
        </div>
        <h1 className="mt-4 font-display text-4xl font-extrabold sm:text-5xl">{subPack.name}</h1>

        <div className="mt-6 grid grid-cols-3 divide-x divide-ink-line rounded-[22px] border border-ink-line bg-ink-surface py-4 shadow-card">
          <div className="px-2 text-center">
            <Icon name="user" size={18} className="mx-auto mb-1.5 text-coral" />
            <p className="text-[10px] text-cream-muted">Nivel</p>
            <p className="mt-0.5 text-xs font-bold capitalize sm:text-sm">{subPack.level}</p>
          </div>
          <div className="px-2 text-center">
            <Icon name="calendar" size={18} className="mx-auto mb-1.5 text-coral" />
            <p className="text-[10px] text-cream-muted">Frecuencia</p>
            <p className="mt-0.5 text-xs font-bold sm:text-sm">{subPack.daysPerWeek} días</p>
          </div>
          <div className="px-2 text-center">
            <p className="mx-auto mb-1 flex h-[18px] items-center justify-center text-lg font-bold text-coral">{isPersonal ? "★" : "$"}</p>
            <p className="text-[10px] text-cream-muted">{isPersonal ? "Tipo de plan" : "Precio de referencia"}</p>
            <p className="mt-0.5 text-xs font-bold sm:text-sm">{isPersonal ? "A medida" : <PriceTag amount={subPack.price} />}</p>
          </div>
        </div>

        {subPack.description && <p className="mt-6 text-sm leading-7 text-cream-muted sm:text-base">{subPack.description}</p>}

        {equipment.length > 0 && (
          <section className="mt-8">
            <h2 className="font-display text-xl font-extrabold">¿Qué necesitás?</h2>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-3">
              {equipment.map((item) => (
                <div key={item} className="card flex min-h-[92px] flex-col items-center justify-center p-3 text-center shadow-none sm:min-w-[130px]">
                  <Icon name={/colchon|mat/i.test(item) ? "map" : "dumbbell"} size={21} className="mb-2 text-coral" />
                  <span className="text-[11px] font-semibold leading-tight">{item}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="mt-8">
          {owned ? (
            <a href="#rutinas" className="btn-primary w-full">Ver mis rutinas <Icon name="arrow-right" size={18} /></a>
          ) : isPersonal ? (
            <p className="card p-4 text-center text-sm text-cream-muted">Este plan personalizado no está activo en tu cuenta.</p>
          ) : user ? (
            <Link to={`/checkout/${subPack.id}`} className="btn-primary w-full">
              {PAYMENTS_ENABLED ? "Quiero este pack" : "Coordinar mi pack"} <Icon name="arrow-right" size={18} />
            </Link>
          ) : (
            <Link to="/ingresar" state={{ from: `/sub-packs/${id}` }} className="btn-primary w-full">Iniciar sesión <Icon name="arrow-right" size={18} /></Link>
          )}
          {owned && <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-moss"><Icon name="check" size={15} /> {isPersonal ? "Este plan personalizado está activo en tu cuenta" : "Este pack ya está activo en tu cuenta"}</p>}
        </div>

        <section id="rutinas" className="mt-10 scroll-mt-24">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-coral">Tu recorrido</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold">Rutinas</h2>
            </div>
            <span className="text-xs text-cream-muted">{subPack.routines.length} entrenamientos</span>
          </div>
          <div className="grid gap-3">
            {subPack.routines.map((routine) => <RoutineRow key={routine.id} routine={routine} locked={!owned} />)}
            {subPack.routines.length === 0 && <p className="card p-6 text-sm text-cream-muted">Todavía no hay rutinas cargadas.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
