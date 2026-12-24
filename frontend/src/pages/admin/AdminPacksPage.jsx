import { useEffect, useMemo, useState } from "react";
import api from "../../api/client";
import Icon from "../../components/Icon";
import RoutineList from "../../components/admin/RoutineList";
import { LEVEL_OPTIONS } from "../../utils/exerciseCatalog";

function normalizeText(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function matchesPackFilters(pack, filters) {
  const search = normalizeText(filters.search.trim());
  if (search) {
    const haystack = [
      pack.name,
      pack.slug,
      pack.description,
      ...(pack.subPacks || []).flatMap((sp) => [sp.name, sp.level, sp.objective, sp.description]),
    ].map(normalizeText).join(" ");
    if (!haystack.includes(search)) return false;
  }
  if (filters.status === "publicados" && !pack.isPublished) return false;
  if (filters.status === "borradores" && pack.isPublished) return false;
  if (filters.level !== "todos") {
    const hasLevel = (pack.subPacks || []).some((sp) => normalizeText(sp.level) === normalizeText(filters.level));
    if (!hasLevel) return false;
  }
  return true;
}

function formErrorMessage(err, fallback) {
  return err?.response?.data?.error || fallback;
}

export default function AdminPacksPage() {
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creatingPack, setCreatingPack] = useState(false);
  const [expanded, setExpanded] = useState({}); // packId -> bool
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ search: "", status: "todos", level: "todos" });
  const filteredPacks = useMemo(
    () => packs.filter((pack) => matchesPackFilters(pack, filters)),
    [packs, filters]
  );
  const hasActiveFilters = filters.search.trim() !== "" || filters.status !== "todos" || filters.level !== "todos";

  async function refresh() {
    try {
      const res = await api.get("/admin/packs");
      // Los planes personalizados de cada clienta se gestionan desde su ficha/solicitud.
      setPacks((res.data.packs || []).filter((pack) => !pack.isPersonalized));
      setError("");
    } catch (err) {
      setError(formErrorMessage(err, "No pudimos cargar los packs."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  function toggleExpand(id) {
    setExpanded((e) => ({ ...e, [id]: !e[id] }));
  }

  async function savePack(data, id) {
    if (id) await api.put(`/admin/packs/${id}`, data);
    else await api.post("/admin/packs", data);
    setCreatingPack(false);
    await refresh();
  }

  async function deletePack(id) {
    if (!confirm("¿Borrar esta carpeta y todo lo que tiene adentro?")) return;
    try {
      await api.delete(`/admin/packs/${id}`);
      await refresh();
    } catch (err) {
      setError(formErrorMessage(err, "No se pudo borrar la carpeta."));
    }
  }

  if (loading) return <p className="text-cream-muted">Cargando...</p>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl">Packs de entrenamiento</h1>
          <p className="mt-1 text-sm text-cream-muted">Creá packs, versiones y rutinas en pocos clics.</p>
        </div>
        <button onClick={() => setCreatingPack((v) => !v)} className="btn-primary">
          + Crear carpeta
        </button>
      </div>

      {error && <p role="alert" className="mb-4 rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{error}</p>}

      {creatingPack && (
        <div className="card p-5 mb-6 animate-slide-up">
          <PackForm onSave={(data) => savePack(data)} onCancel={() => setCreatingPack(false)} />
        </div>
      )}

      <div className="card mb-6 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end">
          <div className="flex-1">
            <label className="label" htmlFor="pack-filter-search">Buscar pack</label>
            <div className="relative">
              <input
                id="pack-filter-search"
                type="search"
                className="input !pl-10"
                placeholder="Nombre del pack, versión o nivel…"
                value={filters.search}
                onChange={(e) => setFilters((current) => ({ ...current, search: e.target.value }))}
              />
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-cream-muted">
                <Icon name="search" size={17} />
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 md:w-auto">
            <div>
              <label className="label" htmlFor="pack-filter-status">Estado</label>
              <select
                id="pack-filter-status"
                className="input"
                value={filters.status}
                onChange={(e) => setFilters((current) => ({ ...current, status: e.target.value }))}
              >
                <option value="todos">Todos</option>
                <option value="publicados">Publicados</option>
                <option value="borradores">Borradores</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="pack-filter-level">Nivel</label>
              <select
                id="pack-filter-level"
                className="input"
                value={filters.level}
                onChange={(e) => setFilters((current) => ({ ...current, level: e.target.value }))}
              >
                <option value="todos">Todos</option>
                {LEVEL_OPTIONS.map((level) => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-cream-muted">
          <p>
            Mostrando <span className="font-bold text-cream">{filteredPacks.length}</span> de {packs.length} {packs.length === 1 ? "pack" : "packs"}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => setFilters({ search: "", status: "todos", level: "todos" })}
              className="font-bold text-coral transition-colors hover:text-coral-dim"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {filteredPacks.map((pack) => (
          <PackRow
            key={pack.id}
            pack={pack}
            expanded={!!expanded[pack.id]}
            onToggle={() => toggleExpand(pack.id)}
            onSave={(data) => savePack(data, pack.id)}
            onDelete={() => deletePack(pack.id)}
            onRefresh={refresh}
          />
        ))}
        {packs.length === 0 && <p className="text-cream-muted">Todavía no creaste ninguna carpeta.</p>}
        {packs.length > 0 && filteredPacks.length === 0 && (
          <div className="card p-8 text-center text-sm text-cream-muted animate-fade-in">
            No hay packs que coincidan con los filtros aplicados.
          </div>
        )}
      </div>
    </div>
  );
}

function PackRow({ pack, expanded, onToggle, onSave, onDelete, onRefresh }) {
  const [editing, setEditing] = useState(false);
  const [creatingSubPack, setCreatingSubPack] = useState(false);

  async function saveSubPack(data) {
    await api.post("/admin/sub-packs", { ...data, packId: pack.id });
    setCreatingSubPack(false);
    await onRefresh();
  }

  if (editing) {
    return (
      <div className="card p-5">
        <PackForm initial={pack} onSave={async (data) => { await onSave(data); setEditing(false); }} onCancel={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <div className="card">
      <div className="p-5 flex items-center justify-between gap-4">
        <button onClick={onToggle} className="flex items-center gap-3 text-left flex-1">
          <span className="text-coral font-display font-bold">{expanded ? "−" : "+"}</span>
          <div>
            <h3 className="font-display font-bold text-lg">{pack.name}</h3>
            <p className="text-xs text-cream-muted">{pack.subPacks?.length || 0} versiones · Orden {pack.order} · {pack.isPublished ? "Publicado" : "Borrador"}</p>
          </div>
        </button>
        <div className="flex gap-2 shrink-0">
          <button onClick={() => setEditing(true)} className="btn-ghost !px-3 !py-1.5 text-xs">Editar</button>
          <button onClick={onDelete} className="btn-ghost !px-3 !py-1.5 text-xs text-coral">Borrar</button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-ink-line p-5 space-y-4">
          {pack.subPacks?.map((sp) => (
            <SubPackRow key={sp.id} subPack={sp} onRefresh={onRefresh} />
          ))}

          {creatingSubPack ? (
            <SubPackForm onSave={saveSubPack} onCancel={() => setCreatingSubPack(false)} />
          ) : (
            <button onClick={() => setCreatingSubPack(true)} className="btn-secondary !py-2 text-sm">
              + Agregar versión (subpack)
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function SubPackRow({ subPack, onRefresh }) {
  const [editing, setEditing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState("");

  async function save(data) {
    await api.put(`/admin/sub-packs/${subPack.id}`, data);
    setEditing(false);
    await onRefresh();
  }

  async function remove() {
    if (!confirm("¿Borrar esta versión y sus rutinas?")) return;
    setError("");
    try {
      await api.delete(`/admin/sub-packs/${subPack.id}`);
      await onRefresh();
    } catch (err) {
      setError(formErrorMessage(err, "No se pudo borrar la versión."));
    }
  }

  async function duplicate() {
    setError("");
    try {
      await api.post(`/admin/sub-packs/${subPack.id}/duplicar`);
      await onRefresh();
    } catch (err) {
      setError(formErrorMessage(err, "No se pudo duplicar la versión."));
    }
  }

  if (editing) {
    return (
      <div className="bg-ink-raised p-4">
        <SubPackForm initial={subPack} onSave={save} onCancel={() => setEditing(false)} />
      </div>
    );
  }

  return (
    <div className="bg-ink-raised">
      <div className="p-4 flex items-center justify-between gap-4">
        <button onClick={() => setExpanded((v) => !v)} className="flex items-center gap-3 text-left flex-1">
          <span className="text-coral font-display font-bold text-sm">{expanded ? "−" : "+"}</span>
          <div>
            <p className="font-semibold">{subPack.name}</p>
            <p className="text-xs text-cream-muted">
              {subPack.level} · {subPack.daysPerWeek} días/sem · ${subPack.price} · Orden {subPack.order} · {subPack.routines?.length || 0} rutinas ·{" "}
              {subPack.isPublished ? "Publicado" : "Borrador"}
            </p>
          </div>
        </button>
        <div className="flex gap-2 shrink-0">
          <button onClick={duplicate} className="btn-ghost !px-3 !py-1.5 text-xs">Duplicar</button>
          <button onClick={() => setEditing(true)} className="btn-ghost !px-3 !py-1.5 text-xs">Editar</button>
          <button onClick={remove} className="btn-ghost !px-3 !py-1.5 text-xs text-coral">Borrar</button>
        </div>
      </div>

      {error && <p role="alert" className="mx-4 mb-3 rounded-xl bg-coral/10 p-3 text-xs font-semibold text-coral-dim">{error}</p>}

      {expanded && (
        <div className="border-t border-ink-line p-4">
          <RoutineList subPack={subPack} onRefresh={onRefresh} />
        </div>
      )}
    </div>
  );
}

// ---- Formularios ----

function normalizeOrder(order) {
  if (order === "" || order === null || order === undefined) return undefined;
  return Number(order);
}

function useFormSubmit(onSave, buildPayload) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    const addAnother = event?.nativeEvent?.submitter?.value === "another";
    setSaving(true);
    setError("");
    try {
      await onSave(buildPayload(), { addAnother });
    } catch (err) {
      setError(formErrorMessage(err, "No se pudo guardar. Revisá los datos e intentá de nuevo."));
    } finally {
      setSaving(false);
    }
  }
  return { saving, error, handleSubmit };
}

function PackForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    description: initial?.description || "",
    coverImageUrl: initial?.coverImageUrl || "",
    order: initial?.order ?? "",
    isPublished: initial?.isPublished ?? false,
  });
  const { saving, error, handleSubmit } = useFormSubmit(onSave, () => {
    const payload = { ...form };
    const order = normalizeOrder(form.order);
    if (order === undefined) delete payload.order;
    else payload.order = order;
    return payload;
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input required className="input" placeholder="Nombre (ej: Full Body Fem)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <textarea className="input" rows={2} placeholder="Descripción" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <input className="input" placeholder="URL de imagen de portada" value={form.coverImageUrl} onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })} />
      <div>
        <label className="label" htmlFor={`pack-order-${initial?.id || "new"}`}>Orden de la carpeta</label>
        <input id={`pack-order-${initial?.id || "new"}`} type="number" min="0" step="1" className="input" placeholder="Automático si queda vacío" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-coral" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
        Publicado (visible para usuarios)
      </label>
      {error && <p role="alert" className="rounded-xl bg-coral/10 p-3 text-xs font-semibold text-coral-dim">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="btn-primary !py-2 text-sm">{saving ? "Guardando…" : "Guardar"}</button>
        <button type="button" onClick={onCancel} className="btn-ghost !py-2 text-sm">Cancelar</button>
      </div>
    </form>
  );
}

function SubPackForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    level: initial?.level || "inicial",
    daysPerWeek: initial?.daysPerWeek || 2,
    price: initial?.price || "",
    description: initial?.description || "",
    objective: initial?.objective || "",
    order: initial?.order ?? "",
    isPublished: initial?.isPublished ?? false,
  });
  const { saving, error, handleSubmit } = useFormSubmit(onSave, () => {
    const payload = { ...form, daysPerWeek: Number(form.daysPerWeek) };
    const order = normalizeOrder(form.order);
    if (order === undefined) delete payload.order;
    else payload.order = order;
    return payload;
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <input required className="input" placeholder="Nombre (ej: Inicial - 2 días)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        <select className="input" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
          <option value="inicial">Inicial</option>
          <option value="intermedio">Intermedio</option>
          <option value="avanzado">Avanzado</option>
        </select>
        <input required type="number" min={1} max={7} step="1" className="input" placeholder="Días/semana" value={form.daysPerWeek} onChange={(e) => setForm({ ...form, daysPerWeek: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <input required type="number" min="0" step="0.01" className="input" placeholder="Precio" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        <div>
          <label className="label" htmlFor={`subpack-order-${initial?.id || "new"}`}>Orden de la versión</label>
          <input id={`subpack-order-${initial?.id || "new"}`} type="number" min="1" step="1" className="input" placeholder="Automático si queda vacío" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} />
        </div>
      </div>
      <input className="input" placeholder="Objetivo (ej: Full Body / Fuerza)" value={form.objective} onChange={(e) => setForm({ ...form, objective: e.target.value })} />
      <textarea className="input" rows={2} placeholder="Descripción" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="accent-coral" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} />
        Publicado
      </label>
      {error && <p role="alert" className="rounded-xl bg-coral/10 p-3 text-xs font-semibold text-coral-dim">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="btn-primary !py-2 text-sm">{saving ? "Guardando…" : "Guardar"}</button>
        <button type="button" onClick={onCancel} className="btn-ghost !py-2 text-sm">Cancelar</button>
      </div>
    </form>
  );
}
