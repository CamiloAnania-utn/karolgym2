import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/client";
import SubPackOption from "../components/SubPackOption";
import Icon from "../components/Icon";
import PageLoader from "../components/PageLoader";
import { getPackImage } from "../utils/images";

export default function PackDetailPage() {
  const { slug } = useParams();
  const [pack, setPack] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setPack(null);
    setError("");
    api.get(`/packs/${slug}`)
      .then((res) => setPack(res.data.pack))
      .catch(() => setError("No pudimos cargar este pack."));
  }, [slug]);

  if (error) return <div className="section py-20 text-center text-cream-muted">{error}</div>;
  if (!pack) return <div className="section"><PageLoader label="Cargando pack..." /></div>;

  return (
    <div className="section max-w-5xl py-6 sm:py-10">
      <Link to="/packs" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-cream-muted hover:text-coral">
        <Icon name="arrow-left" size={17} /> Todos los packs
      </Link>

      <div className="relative h-[270px] overflow-hidden rounded-[28px] bg-cocoa sm:h-[360px]">
        <img src={getPackImage(pack)} alt={pack.name} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-cocoa/90 via-cocoa/15 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-9">
          <p className="detail-text mb-1 text-white/85">Fuerza · Constancia · Bienestar</p>
          <h1 className="font-display text-4xl font-extrabold sm:text-5xl">{pack.name}</h1>
        </div>
      </div>

      {pack.description && <p className="mx-auto mt-6 max-w-2xl text-center text-sm leading-relaxed text-cream-muted sm:text-base">{pack.description}</p>}

      <section className="mx-auto mt-10 max-w-3xl">
        <div className="mb-5">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Hay una opción para vos</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold">Elegí tu versión</h2>
        </div>
        <div className="grid gap-3">
          {pack.subPacks.map((subPack, index) => (
            <SubPackOption key={subPack.id} subPack={subPack} pack={pack} index={index} />
          ))}
          {pack.subPacks.length === 0 && <div className="card p-6 text-sm text-cream-muted">Todavía no hay versiones publicadas de este pack.</div>}
        </div>
        <p className="mt-5 text-center text-xs leading-relaxed text-cream-muted">El precio de referencia corresponde a cada versión. Podés ver las rutinas antes de decidir.</p>
      </section>
    </div>
  );
}
