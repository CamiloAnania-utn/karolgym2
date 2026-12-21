import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import VideoPlayer from "../components/VideoPlayer";
import Icon from "../components/Icon";
import PageLoader from "../components/PageLoader";
import { getFreeImage } from "../utils/images";

export default function FreeContentDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [savedFav, setSavedFav] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/contenido-gratis/${id}`)
      .then((res) => {
        setItem(res.data.item);
        setRequiresLogin(res.data.requiresLogin);
      })
      .catch(() => setError("No pudimos cargar este contenido."));
  }, [id]);

  async function toggleFavorite() {
    if (!user) return;
    await api.post("/cuenta/favoritos", { contentType: "free_content", contentId: id });
    setSavedFav(true);
  }

  if (error) return <div className="section py-20 text-center text-cream-muted">{error}</div>;
  if (!item) return <div className="section"><PageLoader /></div>;

  return (
    <div className="section max-w-4xl py-6 sm:py-10">
      <Link to="/gratis" className="inline-flex items-center gap-2 text-sm font-semibold text-cream-muted hover:text-coral"><Icon name="arrow-left" size={17} /> Contenido gratis</Link>
      <div className="mt-6">
        <span className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-coral">{item.category}</span>
        <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-5xl">{item.title}</h1>
        {item.durationMinutes && <p className="mt-3 flex items-center gap-1.5 text-sm text-cream-muted"><Icon name="clock" size={16} /> {item.durationMinutes} min de entrenamiento</p>}
      </div>

      <VideoPlayer src={item.videoUrl} poster={getFreeImage(item)}>
        {requiresLogin ? (
          <div className="max-w-md text-center">
            <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white/15"><Icon name="lock" /></span>
            <p className="font-display text-xl font-bold">Iniciá sesión para ver este video</p>
            <p className="mx-auto mt-2 max-w-xs text-xs leading-relaxed text-white/75">Es gratis. Solo necesitás una cuenta para reproducirlo y guardar tus favoritos.</p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <Link to="/ingresar" state={{ from: `/gratis/${id}` }} className="btn-primary">Iniciar sesión</Link>
              <Link to="/crear-cuenta" state={{ from: `/gratis/${id}` }} className="btn-secondary !border-white/30 !bg-white/10 !text-white">Crear cuenta</Link>
            </div>
          </div>
        ) : undefined}
      </VideoPlayer>

      {item.description && <p className="mt-7 text-sm leading-7 text-cream-muted sm:text-base">{item.description}</p>}

      {user && (
        <button onClick={toggleFavorite} className="btn-secondary mt-7 w-full sm:w-auto" disabled={savedFav}>
          <Icon name="heart" size={18} className={savedFav ? "fill-coral text-coral" : "text-coral"} />
          {savedFav ? "Guardado en favoritos" : "Guardar en favoritos"}
        </button>
      )}
    </div>
  );
}
