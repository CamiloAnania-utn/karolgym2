import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import FreeContentCard from "../../components/FreeContentCard";
import Icon from "../../components/Icon";
import PageLoader from "../../components/PageLoader";

export default function FavoritesPage() {
  const [freeContents, setFreeContents] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/cuenta/favoritos").then((res) => {
      setFreeContents(res.data.freeContents);
      setRoutines(res.data.routines);
    }).finally(() => setLoading(false));
  }, []);

  const isEmpty = freeContents.length === 0 && routines.length === 0;

  return (
    <div>
      <header className="mb-7">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Guardados para después</p>
        <h1 className="mt-1 page-title">Mis favoritos</h1>
        <p className="mt-2 text-sm text-cream-muted">Ese contenido que querés volver a ver, siempre a mano.</p>
      </header>
      {loading && <PageLoader label="Cargando favoritos..." />}
      {!loading && isEmpty && (
        <div className="card p-8 text-center sm:p-12">
          <span className="icon-chip mx-auto mb-4"><Icon name="heart" /></span>
          <h2 className="font-display text-xl font-bold">Todavía no guardaste favoritos</h2>
          <p className="mt-2 text-sm text-cream-muted">Usá el corazón dentro de un contenido gratuito para encontrarlo acá.</p>
          <Link to="/gratis" className="btn-primary mt-6">Explorar contenido</Link>
        </div>
      )}
      <div className="space-y-8">
        {freeContents.length > 0 && (
          <section>
            <h2 className="mb-4 font-display text-xl font-extrabold">Contenido gratis</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
              {freeContents.map((item) => <FreeContentCard key={item.id} item={item} />)}
            </div>
          </section>
        )}
        {routines.length > 0 && (
          <section>
            <h2 className="mb-4 font-display text-xl font-extrabold">Rutinas</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {routines.map((routine) => (
                <Link key={routine.id} to={`/rutinas/${routine.id}`} className="card group flex items-center gap-4 p-4 shadow-none hover:border-coral/30">
                  <span className="icon-chip"><Icon name="play" size={18} /></span>
                  <p className="min-w-0 flex-1 truncate font-display text-sm font-bold">{routine.title}</p>
                  <Icon name="chevron-right" size={17} className="text-cream-muted group-hover:text-coral" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
