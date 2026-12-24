import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import FreeContentCard from "../components/FreeContentCard";
import Icon from "../components/Icon";
import PageLoader from "../components/PageLoader";

const BASE_CATEGORIES = ["Tecnica", "Movilidad", "CORE", "Running", "Caminatas"];

function uniqueCategories(values) {
  const result = [];
  const seen = new Set();
  for (const value of values) {
    const trimmed = String(value || "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

export default function FreeContentListPage() {
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState(BASE_CATEGORIES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.get("/contenido-gratis")
      .then((res) => {
        const loaded = res.data.items || [];
        setItems(loaded);
        setCategories(uniqueCategories([...BASE_CATEGORIES, ...loaded.map((item) => item.category)]));
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const visibleItems = category ? items.filter((item) => item.category === category) : items;

  return (
    <div className="section py-8 sm:py-12">
      <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-cream-muted hover:text-coral"><Icon name="arrow-left" size={17} /> Inicio</Link>
      <header className="max-w-2xl">
        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Un primer paso, a tu ritmo</p>
        <h1 className="page-title">Contenido gratis</h1>
        <p className="mt-3 text-sm leading-relaxed text-cream-muted sm:text-base">
          Técnica, movilidad y activación para empezar hoy. Iniciá sesión para reproducir los videos y guardar tu recorrido.
        </p>
      </header>

      <div className="no-scrollbar -mx-5 mt-7 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        {["", ...categories].map((item) => (
          <button
            key={item || "todos"}
            onClick={() => setCategory(item)}
            aria-pressed={category === item}
            className={`shrink-0 rounded-full px-5 py-2.5 text-xs font-bold capitalize transition-colors ${
              category === item ? "bg-coral text-white shadow-sm" : "border border-ink-line bg-ink-surface text-cream-muted"
            }`}
          >
            {item || "Todos"}
          </button>
        ))}
      </div>

      {loading ? (
        <PageLoader label="Cargando contenido..." />
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {visibleItems.map((item) => <FreeContentCard key={item.id} item={item} />)}
          {visibleItems.length === 0 && (
            <div className="card col-span-full p-10 text-center text-sm text-cream-muted">Todavía no hay contenido en esta categoría.</div>
          )}
        </div>
      )}
    </div>
  );
}
