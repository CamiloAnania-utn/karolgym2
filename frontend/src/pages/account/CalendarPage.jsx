import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import Icon from "../../components/Icon";
import PageLoader from "../../components/PageLoader";

export default function CalendarPage() {
  const [activePacks, setActivePacks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/cuenta/packs-activos").then((res) => setActivePacks(res.data.activePacks)).finally(() => setLoading(false));
  }, []);

  const total = activePacks.reduce((sum, userPack) => sum + (userPack.subPack.routines?.length || 0), 0);

  return (
    <div>
      <header className="mb-7">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Organizá tu semana</p>
        <h1 className="mt-1 page-title">Mi calendario</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-cream-muted">Tenés {total} rutinas disponibles. Elegí cuál hacer hoy, sin horarios rígidos.</p>
      </header>
      {loading && <PageLoader label="Cargando calendario..." />}
      {!loading && activePacks.length === 0 && (
        <div className="card p-8 text-center">
          <span className="icon-chip mx-auto mb-4"><Icon name="calendar" /></span>
          <p className="font-display text-lg font-bold">Activá un pack para ver tus rutinas acá</p>
          <Link to="/packs" className="btn-primary mt-5">Ver packs</Link>
        </div>
      )}
      <div className="space-y-8">
        {activePacks.map((userPack) => (
          <section key={userPack.id}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold">{userPack.subPack.pack.name} · {userPack.subPack.name}</h2>
              <span className="shrink-0 text-xs text-cream-muted">{userPack.subPack.daysPerWeek} días/sem.</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {userPack.subPack.routines?.map((routine, index) => (
                <Link key={routine.id} to={`/rutinas/${routine.id}`} className="card group flex items-center gap-4 p-4 shadow-none hover:border-coral/30">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-coral/10 text-coral"><Icon name="play" size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold">{index + 1}. {routine.title}</p>
                    <p className="mt-1 text-xs text-cream-muted">{routine.durationMinutes ? `${routine.durationMinutes} min` : "Rutina en video"}</p>
                  </div>
                  <Icon name="chevron-right" size={17} className="text-cream-muted group-hover:text-coral" />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
