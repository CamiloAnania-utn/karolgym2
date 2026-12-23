import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";
import { getPackImage } from "../utils/images";

export default function PersonalizedPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({ objetivo: "", nivel: "", diasDisponibles: "", lesiones: "", comentarios: "" });
  const [requests, setRequests] = useState([]);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) api.get("/personalizados/mias").then((res) => setRequests(res.data.requests)).catch(() => {});
  }, [user]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try {
      await api.post("/personalizados", { formData: form });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo enviar la solicitud");
    }
  }

  const pending = requests.find((request) => request.status === "pendiente");

  return (
    <div className="section max-w-6xl py-6 sm:py-10">
      <div className="grid overflow-hidden rounded-[30px] bg-ink-surface shadow-card lg:grid-cols-[0.85fr_1.15fr]">
        <div className="relative min-h-[250px] lg:min-h-full">
          <img src={getPackImage({}, 1)} alt="Entrenamiento personalizado" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-cocoa/85 via-cocoa/15 to-transparent lg:bg-gradient-to-r lg:from-cocoa/25 lg:to-cocoa/5" />
          <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8 lg:top-0 lg:flex lg:flex-col lg:justify-end">
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur"><Icon name="sparkles" /></span>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/75">Acompañamiento 1:1</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Un plan tan único como vos</h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">Contanos tu objetivo y tu disponibilidad. Karol revisa cada detalle para armar un plan a tu medida.</p>
          </div>
        </div>

        <div className="p-5 sm:p-8 lg:p-10">
          {!user && (
            <div className="flex h-full flex-col items-start justify-center py-5">
              <span className="icon-chip mb-5"><Icon name="user" /></span>
              <h2 className="font-display text-2xl font-extrabold">Empecemos por conocerte</h2>
              <p className="mt-3 text-sm leading-relaxed text-cream-muted">Necesitás una cuenta para enviar tu solicitud y consultar su estado.</p>
              <Link to="/ingresar" state={{ from: "/personalizados" }} className="btn-primary mt-6 w-full">Iniciar sesión <Icon name="arrow-right" size={17} /></Link>
              <p className="mt-3 text-xs leading-relaxed text-cream-muted">¿Todavía no tenés cuenta? Pedile a Karol que te la cree.</p>
            </div>
          )}

          {user && (sent || pending) && (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-moss/10 text-moss"><Icon name="check" size={29} /></span>
              <h2 className="mt-5 font-display text-2xl font-extrabold text-moss">Tu solicitud está en revisión</h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-cream-muted">Karol va a revisar personalmente tu objetivo y disponibilidad. Te avisamos apenas esté lista.</p>
              <Link to="/cuenta" className="btn-secondary mt-6">Volver a mi espacio</Link>
            </div>
          )}

          {user && !sent && !pending && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="mb-2">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Contanos sobre vos</p>
                <h2 className="mt-1 font-display text-2xl font-extrabold">Solicitud personalizada</h2>
              </div>
              <div>
                <label className="label" htmlFor="personal-goal">¿Cuál es tu objetivo principal?</label>
                <input id="personal-goal" required className="input" placeholder="Por ejemplo: ganar fuerza y sentirme mejor" value={form.objetivo} onChange={(event) => setForm({ ...form, objetivo: event.target.value })} />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="personal-level">Nivel actual</label>
                  <select id="personal-level" required className="input" value={form.nivel} onChange={(event) => setForm({ ...form, nivel: event.target.value })}>
                    <option value="">Elegí una opción</option><option value="inicial">Inicial</option><option value="intermedio">Intermedio</option><option value="avanzado">Avanzado</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="personal-days">Días disponibles por semana</label>
                  <input id="personal-days" required className="input" placeholder="Ej. 3 días" value={form.diasDisponibles} onChange={(event) => setForm({ ...form, diasDisponibles: event.target.value })} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="personal-injuries">¿Alguna lesión o molestia a tener en cuenta?</label>
                <textarea id="personal-injuries" className="input" rows={3} value={form.lesiones} onChange={(event) => setForm({ ...form, lesiones: event.target.value })} />
              </div>
              <div>
                <label className="label" htmlFor="personal-comments">Comentarios adicionales</label>
                <textarea id="personal-comments" className="input" rows={3} value={form.comentarios} onChange={(event) => setForm({ ...form, comentarios: event.target.value })} />
              </div>
              {error && <p role="alert" className="rounded-xl bg-coral/10 p-3 text-sm font-semibold text-coral-dim">{error}</p>}
              <button type="submit" className="btn-primary w-full">Enviar solicitud <Icon name="arrow-right" size={18} /></button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
