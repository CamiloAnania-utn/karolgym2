import { useEffect, useMemo, useState } from "react";
import api from "../../api/client";
import Icon from "../../components/Icon";
import {
  CATEGORY_OPTIONS,
  DURATION_OPTIONS,
  EQUIPMENT_OPTIONS,
  EXERCISE_CATEGORIES,
  LEVEL_OPTIONS,
  OBJECTIVE_OPTIONS,
  RECOMMENDED_EXERCISES,
  ROUTINE_TEMPLATES,
} from "../../utils/exerciseCatalog";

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
      setPacks(res.data.packs);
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
  const [creatingRoutine, setCreatingRoutine] = useState(false);
  const [routineFormKey, setRoutineFormKey] = useState(0);
  const [error, setError] = useState("");
  const nextRoutineOrder = Math.max(0, ...(subPack.routines || []).map((routine) => Number(routine.order) || 0)) + 1;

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

  async function saveRoutine(data, meta = {}) {
    await api.post("/admin/rutinas", { ...data, subPackId: subPack.id });
    await onRefresh();
    if (meta.addAnother) {
      // Deja el formulario listo para cargar el siguiente día sin volver a abrirlo.
      setRoutineFormKey((value) => value + 1);
    } else {
      setCreatingRoutine(false);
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
        <div className="border-t border-ink-line p-4 space-y-3">
          {subPack.routines?.map((r) => (
            <RoutineRowAdmin key={r.id} routine={r} onRefresh={onRefresh} />
          ))}
          {creatingRoutine ? (
            <RoutineForm
              key={routineFormKey}
              nextOrder={nextRoutineOrder}
              onSave={saveRoutine}
              onCancel={() => setCreatingRoutine(false)}
            />
          ) : (
            <button onClick={() => { setRoutineFormKey((value) => value + 1); setCreatingRoutine(true); }} className="btn-ghost !py-2 text-sm">
              + Agregar rutina (día)
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function RoutineRowAdmin({ routine, onRefresh }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  async function save(data) {
    await api.put(`/admin/rutinas/${routine.id}`, data);
    setEditing(false);
    await onRefresh();
  }
  async function remove() {
    if (!confirm("¿Borrar esta rutina?")) return;
    setError("");
    try {
      await api.delete(`/admin/rutinas/${routine.id}`);
      await onRefresh();
    } catch (err) {
      setError(formErrorMessage(err, "No se pudo borrar la rutina."));
    }
  }

  async function duplicate() {
    setError("");
    try {
      await api.post(`/admin/rutinas/${routine.id}/duplicar`);
      await onRefresh();
    } catch (err) {
      setError(formErrorMessage(err, "No se pudo duplicar la rutina."));
    }
  }

  if (editing) return <RoutineForm initial={routine} onSave={save} onCancel={() => setEditing(false)} />;

  const exerciseNames = (routine.exercises || []).map((exercise) => exercise.name).filter(Boolean);

  return (
    <div className="bg-ink px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="font-semibold text-sm">Día {routine.order} · {routine.title}</p>
          <p className="text-xs text-cream-muted">{routine.durationMinutes ? `${routine.durationMinutes} min` : "Sin duración"} {routine.videoUrl ? "· video cargado" : "· sin video"} · {exerciseNames.length} ejercicios</p>
          {exerciseNames.length > 0 && (
            <p className="mt-0.5 truncate text-[11px] text-cream-muted/80" title={exerciseNames.join(", ")}>
              {exerciseNames.slice(0, 4).join(", ")}{exerciseNames.length > 4 ? ` +${exerciseNames.length - 4}` : ""}
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <button onClick={duplicate} className="btn-ghost !px-3 !py-1 text-xs">Duplicar</button>
          <button onClick={() => setEditing(true)} className="btn-ghost !px-3 !py-1 text-xs">Editar</button>
          <button onClick={remove} className="btn-ghost !px-3 !py-1 text-xs text-coral">Borrar</button>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 rounded-xl bg-coral/10 p-2 text-xs font-semibold text-coral-dim">{error}</p>}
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

function ChipGroup({ options, value, onChange, allowCustom = true, customPlaceholder = "Personalizado", customInputProps = {} }) {
  const [customMode, setCustomMode] = useState(false);
  const isPreset = options.includes(value);
  const showCustom = customMode || (!!value && !isPreset);

  useEffect(() => {
    if (isPreset) setCustomMode(false);
  }, [value, isPreset]);

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option === value;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setCustomMode(false);
                onChange(option);
              }}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-all duration-200 active:scale-95 ${
                active
                  ? "border-coral bg-coral text-white shadow-sm"
                  : "border-ink-line bg-ink-surface text-cream-muted hover:border-coral/40 hover:text-coral"
              }`}
            >
              {option}
            </button>
          );
        })}
        {allowCustom && (
          <button
            type="button"
            aria-pressed={showCustom}
            onClick={() => {
              if (showCustom) {
                setCustomMode(false);
                onChange("");
              } else {
                setCustomMode(true);
                onChange("");
              }
            }}
            className={`rounded-full border border-dashed px-3 py-1.5 text-xs font-bold transition-all duration-200 active:scale-95 ${
              showCustom
                ? "border-coral text-coral"
                : "border-ink-line text-cream-muted hover:border-coral/40 hover:text-coral"
            }`}
          >
            + Otro
          </button>
        )}
      </div>
      {showCustom && (
        <input
          className="input mt-2 animate-fade-in !py-2 text-sm"
          aria-label={customPlaceholder}
          placeholder={customPlaceholder}
          value={isPreset ? "" : value}
          onChange={(event) => onChange(event.target.value)}
          {...customInputProps}
        />
      )}
    </div>
  );
}

function RoutineForm({ initial, nextOrder, onSave, onCancel }) {
  const isNew = !initial;
  const suggestedOrder = Number.isFinite(Number(nextOrder)) && Number(nextOrder) > 0 ? Number(nextOrder) : "";
  const suggestedTitle = suggestedOrder ? `Día ${suggestedOrder}` : "Día 1";
  const uid = initial?.id || "new";

  const [titleTouched, setTitleTouched] = useState(!isNew);
  const [customError, setCustomError] = useState("");
  const [form, setForm] = useState({
    title: initial?.title || suggestedTitle,
    videoUrl: initial?.videoUrl || "",
    description: initial?.description || "",
    durationMinutes: String(initial?.durationMinutes ?? 45),
    equipment: initial?.equipment || "Mancuernas + colchoneta",
    level: initial?.level || "Inicial",
    objective: initial?.objective || "Full Body",
    order: initial?.order ?? "",
    categories: Array.isArray(initial?.categories) ? initial.categories : [],
    exercises: Array.isArray(initial?.exercises)
      ? initial.exercises.map((exercise) => ({
          name: exercise.name || "",
          sets: Number(exercise.sets) || 4,
          videoUrl: exercise.videoUrl || "",
        }))
      : [],
    exerciseCategory: "Todos",
    customName: "",
    customSets: 3,
    showAdvanced: false,
    templateId: null,
  });
  const { saving, error, handleSubmit } = useFormSubmit(onSave, () => {
    const payload = {
      title: form.title.trim() || (form.order !== "" ? `Día ${form.order}` : suggestedTitle),
      videoUrl: form.videoUrl.trim(),
      description: form.description.trim(),
      durationMinutes: form.durationMinutes === "" ? undefined : Number(form.durationMinutes),
      equipment: form.equipment.trim(),
      level: form.level.trim(),
      objective: form.objective.trim(),
      categories: form.categories.length ? form.categories : (form.objective.trim() ? [form.objective.trim()] : []),
      exercises: form.exercises.map((exercise) => ({
        name: exercise.name.trim(),
        sets: Number(exercise.sets),
        ...(exercise.videoUrl?.trim() ? { videoUrl: exercise.videoUrl.trim() } : {}),
      })),
    };
    if (payload.durationMinutes === undefined || Number.isNaN(payload.durationMinutes)) delete payload.durationMinutes;
    const order = normalizeOrder(form.order);
    if (order === undefined) delete payload.order;
    else payload.order = order;
    return payload;
  });

  function applyTemplate(template) {
    setCustomError("");
    setForm((current) => ({
      ...current,
      templateId: template.id,
      exercises: template.exercises.map((exercise) => ({ ...exercise })),
      ...(template.meta
        ? {
            objective: template.meta.objective,
            categories: [...template.meta.categories],
            equipment: template.meta.equipment,
            durationMinutes: String(template.meta.durationMinutes),
            level: template.meta.level,
          }
        : {}),
    }));
  }

  function toggleRecommended(exercise) {
    setCustomError("");
    setForm((current) => {
      const key = normalizeText(exercise.name);
      const alreadyAdded = current.exercises.some((item) => normalizeText(item.name) === key);
      if (alreadyAdded) {
        return {
          ...current,
          templateId: null,
          exercises: current.exercises.filter((item) => normalizeText(item.name) !== key),
        };
      }
      return {
        ...current,
        templateId: null,
        exercises: [...current.exercises, { name: exercise.name, sets: exercise.sets }],
      };
    });
  }

  function changeSets(index, delta) {
    setForm((current) => ({
      ...current,
      templateId: null,
      exercises: current.exercises.map((exercise, position) => (
        position === index
          ? { ...exercise, sets: Math.min(20, Math.max(1, Number(exercise.sets) + delta)) }
          : exercise
      )),
    }));
  }

  function updateExerciseVideo(index, value) {
    setForm((current) => ({
      ...current,
      templateId: null,
      exercises: current.exercises.map((exercise, position) => (
        position === index ? { ...exercise, videoUrl: value } : exercise
      )),
    }));
  }

  function removeExercise(index) {
    setForm((current) => ({
      ...current,
      templateId: null,
      exercises: current.exercises.filter((_, position) => position !== index),
    }));
  }

  function addCustomExercise() {
    const name = form.customName.trim();
    if (!name) return;
    if (name.length > 120) {
      setCustomError("El nombre del ejercicio no puede superar los 120 caracteres.");
      return;
    }
    const sets = Number(form.customSets);
    if (!Number.isInteger(sets) || sets < 1 || sets > 20) {
      setCustomError("Las series deben ser un número entero entre 1 y 20.");
      return;
    }
    const key = normalizeText(name);
    if (form.exercises.some((exercise) => normalizeText(exercise.name) === key)) {
      setCustomError("Ese ejercicio ya está en la rutina.");
      return;
    }
    setCustomError("");
    setForm((current) => ({
      ...current,
      templateId: null,
      customName: "",
      exercises: [...current.exercises, { name, sets }],
    }));
  }

  function toggleCategory(category) {
    setForm((current) => ({
      ...current,
      categories: current.categories.includes(category)
        ? current.categories.filter((item) => item !== category)
        : [...current.categories, category],
    }));
  }

  function updateOrder(value) {
    setForm((current) => ({
      ...current,
      order: value,
      title: !titleTouched && value !== "" ? `Día ${value}` : current.title,
    }));
  }

  const totalSets = form.exercises.reduce((total, exercise) => total + (Number(exercise.sets) || 0), 0);
  const selectedNames = new Set(form.exercises.map((exercise) => normalizeText(exercise.name)));
  const visibleRecommended = RECOMMENDED_EXERCISES.filter(
    (exercise) => form.exerciseCategory === "Todos" || exercise.category === form.exerciseCategory
  );
  const categoryOptions = [...new Set([...CATEGORY_OPTIONS, ...form.categories])];

  return (
    <form onSubmit={handleSubmit} className="animate-slide-up space-y-4 rounded-2xl border border-ink-line bg-ink p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-extrabold">{isNew ? `Nueva rutina · ${form.title || suggestedTitle}` : `Editar ${initial.title}`}</p>
          <p className="mt-0.5 text-xs text-cream-muted">Elegí una plantilla o armá la lista tocando ejercicios recomendados.</p>
        </div>
        <label className="w-full sm:w-52">
          <span className="label !mb-1 text-xs">Título del día</span>
          <input
            required
            className="input !py-2 text-sm"
            placeholder="Ej: Día 1"
            value={form.title}
            onChange={(event) => {
              setTitleTouched(true);
              setForm({ ...form, title: event.target.value });
            }}
          />
        </label>
      </div>

      <section className="rounded-2xl border border-ink-line bg-ink-raised/60 p-3">
        <div className="flex items-center gap-2">
          <span className="icon-chip"><Icon name="sparkles" size={16} /></span>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-coral">Plantillas rápidas</p>
            <p className="text-[10px] text-cream-muted">Un toque completa ejercicios, objetivo, nivel y materiales. Después podés ajustar todo.</p>
          </div>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {ROUTINE_TEMPLATES.map((template) => {
            const active = form.templateId === template.id;
            return (
              <button
                key={template.id}
                type="button"
                aria-pressed={active}
                onClick={() => applyTemplate(template)}
                className={`rounded-2xl border px-3 py-2 text-left transition-all duration-200 active:scale-[0.98] ${
                  active
                    ? "border-coral bg-coral/10"
                    : "border-ink-line bg-ink-surface hover:border-coral/40 hover:bg-coral/5"
                }`}
              >
                <p className={`text-xs font-bold ${active ? "text-coral" : "text-cream"}`}>{template.label}</p>
                <p className="mt-0.5 text-[10px] text-cream-muted">{template.description} · {template.exercises.length} ejercicios</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-ink-line bg-ink-raised/60 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-coral">Ejercicios y series</p>
            <p className="mt-0.5 text-[10px] text-cream-muted">Se precargan en el modo entreno de la usuaria.</p>
          </div>
          <span className="badge border-ink-line bg-ink-surface text-cream-muted">
            {form.exercises.length} {form.exercises.length === 1 ? "ejercicio" : "ejercicios"} · {totalSets} series
          </span>
        </div>

        {form.exercises.length === 0 ? (
          <p className="mt-3 rounded-xl bg-ink-surface px-3 py-2 text-xs text-cream-muted">
            Todavía no hay ejercicios. Tocá una plantilla o elegí ejercicios recomendados abajo.
          </p>
        ) : (
          <ol className="mt-3 space-y-2">
            {form.exercises.map((exercise, index) => (
              <li
                key={`${exercise.name}-${index}`}
                className="animate-pop-in rounded-2xl border border-ink-line bg-ink-surface px-3 py-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-coral/10 text-[11px] font-bold text-coral">
                      {index + 1}
                    </span>
                    <p className="truncate text-sm font-semibold">{exercise.name}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => changeSets(index, -1)}
                      disabled={Number(exercise.sets) <= 1}
                      aria-label={`Restar una serie a ${exercise.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-ink-line text-sm font-bold text-cream-muted transition-colors hover:border-coral hover:text-coral disabled:opacity-40"
                    >
                      −
                    </button>
                    <span className="min-w-[62px] text-center text-xs font-bold text-cream">
                      {exercise.sets} {Number(exercise.sets) === 1 ? "serie" : "series"}
                    </span>
                    <button
                      type="button"
                      onClick={() => changeSets(index, 1)}
                      disabled={Number(exercise.sets) >= 20}
                      aria-label={`Sumar una serie a ${exercise.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-ink-line text-sm font-bold text-cream-muted transition-colors hover:border-coral hover:text-coral disabled:opacity-40"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => removeExercise(index)}
                      aria-label={`Quitar ${exercise.name}`}
                      className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-cream-muted transition-colors hover:bg-coral/10 hover:text-coral"
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="url"
                    inputMode="url"
                    className="input !py-1.5 text-xs"
                    placeholder="Link de YouTube Shorts para la técnica (opcional)"
                    aria-label={`Link del video de técnica para ${exercise.name}`}
                    value={exercise.videoUrl || ""}
                    onChange={(event) => updateExerciseVideo(index, event.target.value)}
                  />
                  {exercise.videoUrl?.trim() && (
                    <span className="shrink-0 text-[10px] font-bold text-moss">Video cargado</span>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-cream/80">Ejercicios recomendados</p>
            <p className="text-[10px] text-cream-muted">Tocá para agregar o quitar. El número indica las series sugeridas.</p>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {["Todos", ...EXERCISE_CATEGORIES].map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={form.exerciseCategory === category}
                onClick={() => setForm((current) => ({ ...current, exerciseCategory: category }))}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-all duration-200 ${
                  form.exerciseCategory === category
                    ? "bg-coral text-white"
                    : "border border-ink-line bg-ink-surface text-cream-muted hover:border-coral/40 hover:text-coral"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {visibleRecommended.map((exercise) => {
              const active = selectedNames.has(normalizeText(exercise.name));
              return (
                <button
                  key={exercise.name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleRecommended(exercise)}
                  className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-semibold transition-all duration-200 active:scale-[0.98] ${
                    active
                      ? "border-coral bg-coral/10 text-coral"
                      : "border-ink-line bg-ink-surface text-cream hover:border-coral/40 hover:bg-coral/5"
                  }`}
                >
                  <span className="min-w-0 truncate">{exercise.name}</span>
                  <span className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active ? "bg-coral text-white" : "bg-ink-raised text-cream-muted"
                  }`}>
                    {active && <Icon name="check" size={11} />}
                    {exercise.sets}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 border-t border-ink-line pt-3">
          <p className="text-xs font-bold text-cream/80">¿Falta alguno? Creá uno personalizado</p>
          <div className="mt-2 grid grid-cols-[1fr_74px_auto] gap-2">
            <input
              className="input !py-2 text-sm"
              maxLength={120}
              placeholder="Nombre del ejercicio"
              aria-label="Nombre del ejercicio personalizado"
              value={form.customName}
              onChange={(event) => {
                setCustomError("");
                setForm({ ...form, customName: event.target.value });
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addCustomExercise();
                }
              }}
            />
            <input
              type="number"
              min="1"
              max="20"
              step="1"
              className="input !py-2 text-center text-sm"
              aria-label="Series del ejercicio personalizado"
              title="Cantidad de series"
              value={form.customSets}
              onChange={(event) => {
                setCustomError("");
                setForm({ ...form, customSets: event.target.value });
              }}
            />
            <button type="button" onClick={addCustomExercise} disabled={!form.customName.trim()} className="btn-secondary !min-h-0 !rounded-2xl !px-3 !py-2 text-xs">
              <Icon name="plus" size={14} /> Agregar
            </button>
          </div>
          {customError && <p role="alert" className="mt-2 animate-fade-in text-xs font-semibold text-coral-dim">{customError}</p>}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="label !mb-1.5">Duración</p>
          <ChipGroup
            options={DURATION_OPTIONS.map(String)}
            value={form.durationMinutes}
            onChange={(value) => setForm({ ...form, durationMinutes: value })}
            customPlaceholder="Minutos (ej: 35)"
            customInputProps={{ type: "number", min: 1, max: 1000, step: 1 }}
          />
          <p className="mt-1 text-[10px] text-cream-muted">Minutos.</p>
        </div>
        <div>
          <p className="label !mb-1.5">Nivel</p>
          <ChipGroup options={LEVEL_OPTIONS} value={form.level} onChange={(value) => setForm({ ...form, level: value })} customPlaceholder="Nivel personalizado" />
        </div>
        <div>
          <p className="label !mb-1.5">Objetivo</p>
          <ChipGroup options={OBJECTIVE_OPTIONS} value={form.objective} onChange={(value) => setForm({ ...form, objective: value })} customPlaceholder="Objetivo personalizado" />
        </div>
        <div>
          <p className="label !mb-1.5">Elementos</p>
          <ChipGroup options={EQUIPMENT_OPTIONS} value={form.equipment} onChange={(value) => setForm({ ...form, equipment: value })} customPlaceholder="Elementos personalizados" />
        </div>
      </section>

      <div>
        <label className="label !mb-1.5" htmlFor={`routine-video-${uid}`}>Link del video</label>
        <input
          id={`routine-video-${uid}`}
          className="input"
          placeholder="https://… (opcional)"
          value={form.videoUrl}
          onChange={(event) => setForm({ ...form, videoUrl: event.target.value })}
        />
      </div>

      <div>
        <button
          type="button"
          onClick={() => setForm((current) => ({ ...current, showAdvanced: !current.showAdvanced }))}
          className="flex items-center gap-1.5 text-xs font-bold text-cream-muted transition-colors hover:text-coral"
          aria-expanded={form.showAdvanced}
        >
          <Icon name="chevron-down" size={14} className={`transition-transform duration-200 ${form.showAdvanced ? "rotate-180" : ""}`} />
          Más opciones: día, categorías y descripción
        </button>
        {form.showAdvanced && (
          <div className="mt-3 animate-fade-in space-y-3 rounded-2xl border border-ink-line bg-ink-raised/50 p-3">
            <div>
              <p className="label !mb-1.5">Categorías</p>
              <div className="flex flex-wrap gap-2">
                {categoryOptions.map((category) => {
                  const active = form.categories.includes(category);
                  return (
                    <button
                      key={category}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleCategory(category)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-all duration-200 active:scale-95 ${
                        active
                          ? "border-coral bg-coral text-white"
                          : "border-ink-line bg-ink-surface text-cream-muted hover:border-coral/40 hover:text-coral"
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="label !mb-1.5" htmlFor={`routine-order-${uid}`}>Orden / día</label>
              <input
                id={`routine-order-${uid}`}
                type="number"
                min="1"
                step="1"
                className="input !py-2 text-sm"
                placeholder={`Automático (${suggestedTitle})`}
                value={form.order}
                onChange={(event) => updateOrder(event.target.value)}
              />
              <p className="mt-1 text-[10px] text-cream-muted">Si queda vacío se asigna el siguiente día libre. El día 1 es la vista previa gratis.</p>
            </div>
            <div>
              <label className="label !mb-1.5" htmlFor={`routine-description-${uid}`}>Descripción de la clase</label>
              <textarea
                id={`routine-description-${uid}`}
                className="input text-sm"
                rows={2}
                placeholder="Ej: Tren inferior + core. Incluye calentamiento y vuelta a la calma."
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </div>
          </div>
        )}
      </div>

      {error && <p role="alert" className="animate-fade-in rounded-xl bg-coral/10 p-3 text-xs font-semibold text-coral-dim">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" value="save" disabled={saving} className="btn-primary !py-2 text-sm">
          {saving ? "Guardando…" : isNew ? "Crear rutina" : "Guardar cambios"}
        </button>
        {isNew && (
          <button type="submit" value="another" disabled={saving} className="btn-secondary !py-2 text-sm">
            {saving ? "Guardando…" : "Crear y agregar otro día"}
          </button>
        )}
        <button type="button" onClick={onCancel} className="btn-ghost !py-2 text-sm">Cancelar</button>
      </div>
    </form>
  );
}
