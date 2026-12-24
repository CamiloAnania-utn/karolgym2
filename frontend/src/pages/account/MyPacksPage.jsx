import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import LevelBadge from "../../components/LevelBadge";
import Icon from "../../components/Icon";
import PageLoader from "../../components/PageLoader";
import { getPackImage } from "../../utils/images";

export default function MyPacksPage() {
  const [activePacks, setActivePacks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/cuenta/packs-activos").then((res) => setActivePacks(res.data.activePacks)).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <header className="mb-7">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Tu biblioteca</p>
        <h1 className="mt-1 page-title">Mis packs</h1>
        <p className="mt-2 text-sm text-cream-muted">Todo lo que tenés disponible para entrenar a tu ritmo.</p>
      </header>
      {loading && <PageLoader label="Cargando tus packs..." />}
      {!loading && activePacks.length === 0 && (
        <div className="card p-8 text-center sm:p-12">
          <span className="icon-chip mx-auto mb-4"><Icon name="pack" /></span>
          <h2 className="font-display text-xl font-bold">Todavía no tenés packs activos</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm text-cream-muted">Encontrá un programa que se adapte a tu nivel y a tus días disponibles.</p>
          <Link to="/packs" className="btn-primary mt-6">Explorar packs</Link>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {activePacks.map((userPack, index) => {
          const pack = userPack.subPack.pack;
          const isPersonal = !!pack?.isPersonalized;
          return (
          <Link key={userPack.id} to={`/sub-packs/${userPack.subPack.id}`} className="card group overflow-hidden transition hover:shadow-soft">
            <div className="relative h-36 overflow-hidden">
              <img src={getPackImage(pack, index)} alt={pack.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-cocoa/65 to-transparent" />
              <p className="absolute bottom-4 left-4 font-display text-xl font-bold text-white">{pack.name}</p>
              {isPersonal && <span className="absolute right-4 top-4 rounded-full bg-coral px-2.5 py-1 text-[10px] font-bold text-white">Personalizado</span>}
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold">{isPersonal ? "Plan personalizado de entrenamiento" : userPack.subPack.name}</h2>
                  <p className="mt-1 text-xs text-cream-muted">{userPack.subPack.routines?.length || 0} rutinas disponibles</p>
                </div>
                <LevelBadge level={userPack.subPack.level} />
              </div>
              <span className="mt-4 flex items-center gap-1 text-xs font-bold text-coral">Ver rutinas <Icon name="arrow-right" size={15} /></span>
            </div>
          </Link>
          );
        })}
      </div>
    </div>
  );
}
