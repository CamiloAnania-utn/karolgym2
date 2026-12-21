import { useEffect, useState } from "react";
import api from "../api/client";
import PackCard from "../components/PackCard";
import PageLoader from "../components/PageLoader";

const FILTERS = ["Todos", "Full Body", "Fuerza", "Running"];

function normalize(value) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export default function PacksCatalogPage() {
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("Todos");

  useEffect(() => {
    api.get("/packs")
      .then((res) => setPacks(res.data.packs))
      .catch(() => setError("No pudimos cargar los packs. Intentá nuevamente."))
      .finally(() => setLoading(false));
  }, []);

  const visiblePacks = filter === "Todos"
    ? packs
    : packs.filter((pack) => normalize(JSON.stringify(pack)).includes(normalize(filter)));

  return (
    <div className="section py-8 sm:py-12">
      <header className="max-w-2xl">
        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Movete a tu manera</p>
        <h1 className="page-title">Packs de entrenamiento</h1>
        <p className="mt-3 text-sm leading-relaxed text-cream-muted sm:text-base">
          Elegí tu objetivo y después la versión que mejor se adapte a tu nivel y tus días disponibles.
        </p>
      </header>

      <div className="no-scrollbar -mx-5 mt-7 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        {FILTERS.map((item) => (
          <button
            key={item}
            onClick={() => setFilter(item)}
            aria-pressed={filter === item}
            className={`shrink-0 rounded-full px-5 py-2.5 text-xs font-bold transition-colors ${
              filter === item ? "bg-coral text-white shadow-sm" : "border border-ink-line bg-ink-surface text-cream-muted"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {loading && <PageLoader label="Cargando packs..." />}
      {error && <div className="card mt-8 p-6 text-sm text-coral">{error}</div>}

      {!loading && !error && (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePacks.map((pack, index) => <PackCard key={pack.id} pack={pack} index={index} />)}
        </div>
      )}
      {!loading && !error && visiblePacks.length === 0 && (
        <div className="card mt-8 p-10 text-center">
          <p className="font-display text-lg font-bold">No encontramos packs en esta categoría.</p>
          <button onClick={() => setFilter("Todos")} className="btn-secondary mt-5">Ver todos</button>
        </div>
      )}
    </div>
  );
}
