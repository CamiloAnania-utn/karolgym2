import { useEffect, useState } from "react";
import api from "../../api/client";
import Icon from "../../components/Icon";

export default function ChecksPage() {
  const [tab, setTab] = useState("mios");
  const [mine, setMine] = useState([]);
  const [community, setCommunity] = useState([]);
  const [form, setForm] = useState({ note: "", visibility: "privado" });

  useEffect(() => {
    api.get("/checks/mios").then((res) => setMine(res.data.checks)).catch(() => {});
    api.get("/checks/comunidad").then((res) => setCommunity(res.data.checks)).catch(() => {});
  }, []);

  async function createCheck(event) {
    event.preventDefault();
    const res = await api.post("/checks", form);
    setMine((current) => [res.data.check, ...current]);
    if (form.visibility === "publico") setCommunity((current) => [{ ...res.data.check, user: { name: "Vos" } }, ...current]);
    setForm({ note: "", visibility: "privado" });
  }

  const visibleChecks = tab === "mios" ? mine : community;

  return (
    <div className="space-y-7">
      <header>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Celebrar también es entrenar</p>
        <h1 className="mt-1 page-title">Mis checks</h1>
        <p className="mt-2 text-sm text-cream-muted">Dejá registro de cómo te fue y compartí tu logro si querés.</p>
      </header>

      <form onSubmit={createCheck} className="card space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="icon-chip"><Icon name="check" /></span>
          <p className="font-display text-lg font-bold">Hoy entrené. ¡Check!</p>
        </div>
        <label className="sr-only" htmlFor="check-note">¿Cómo te fue hoy?</label>
        <textarea id="check-note" className="input" rows={3} placeholder="¿Cómo te fue hoy?" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-2 text-sm text-cream-muted">
            <input type="checkbox" className="h-4 w-4 accent-coral" checked={form.visibility === "publico"} onChange={(event) => setForm({ ...form, visibility: event.target.checked ? "publico" : "privado" })} />
            Compartir con la comunidad
          </label>
          <button type="submit" className="btn-primary !min-h-10 !px-5 !py-2">Publicar check</button>
        </div>
      </form>

      <div className="flex gap-2">
        {["mios", "comunidad"].map((item) => (
          <button key={item} onClick={() => setTab(item)} aria-pressed={tab === item} className={`rounded-full px-5 py-2.5 text-xs font-bold ${tab === item ? "bg-coral text-white" : "border border-ink-line bg-ink-surface text-cream-muted"}`}>
            {item === "mios" ? "Mis checks" : "Comunidad"}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visibleChecks.map((check) => (
          <article key={check.id} className="card p-5 shadow-none">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-coral/10 text-coral"><Icon name="user" size={17} /></span>
                <p className="font-display text-sm font-bold">{check.user?.name || "Vos"}</p>
              </div>
              <p className="text-xs text-cream-muted">{new Date(check.createdAt).toLocaleDateString("es-AR")}</p>
            </div>
            {check.note && <p className="mt-4 text-sm leading-relaxed text-cream-muted">{check.note}</p>}
          </article>
        ))}
        {visibleChecks.length === 0 && <div className="card p-8 text-center text-sm text-cream-muted">Todavía no hay checks acá. El primero puede ser tuyo.</div>}
      </div>
    </div>
  );
}
