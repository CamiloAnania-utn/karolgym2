import { useEffect, useState } from "react";
import api from "../../api/client";
import Icon from "../../components/Icon";

function formErrorMessage(err, fallback) {
  return err?.response?.data?.error || fallback;
}

export default function AdminPacksPage() {
  const [packs, setPacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creatingPack, setCreatingPack] = useState(false);
  const [expanded, setExpanded] = useState({}); // packId -> bool
  const [error, setError] = useState("");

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
      <div className="flex items-center justify-between mb-8 gap-4">
        <h1 className="font-display font-extrabold text-3xl">Packs de entrenamiento</h1>
        <button onClick={() => setCreatingPack((v) => !v)} className="btn-primary">
          + Crear carpeta
        </button>
      </div>

      {error && <p role="alert" className="mb-4 rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{error}</p>}

      {creatingPack && (
        <div className="card p-5 mb-6">
          <PackForm onSave={(data) => savePack(data)} onCancel={() => setCreatingPack(false)} />
        </div>
      )}

      <div className="space-y-4">
        {packs.map((pack) => (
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

  async function saveRoutine(data) {
    await api.post("/admin/rutinas", { ...data, subPackId: subPack.id });
    setCreatingRoutine(false);
    await onRefresh();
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
            <RoutineForm onSave={saveRoutine} onCancel={() => setCreatingRoutine(false)} />
          ) : (
            <button onClick={() => setCreatingRoutine(true)} className="btn-ghost !py-2 text-sm">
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

  return (
    <div className="bg-ink px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold text-sm">Día {routine.order} · {routine.title}</p>
          <p className="text-xs text-cream-muted">{routine.durationMinutes ? `${routine.durationMinutes} min` : "Sin duración"} {routine.videoUrl ? "· video cargado" : "· sin video"} · {routine.exercises?.length || 0} ejercicios</p>
        </div>
        <div className="flex gap-2 shrink-0">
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
    setSaving(true);
    setError("");
    try {
      await onSave(buildPayload());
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

function RoutineForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: initial?.title || "",
    videoUrl: initial?.videoUrl || "",
    description: initial?.description || "",
    durationMinutes: initial?.durationMinutes ?? "",
    equipment: initial?.equipment || "",
    level: initial?.level || "",
    objective: initial?.objective || "",
    order: initial?.order ?? "",
    categories: (initial?.categories || []).join(", "),
    exercises: Array.isArray(initial?.exercises)
      ? initial.exercises.map((exercise) => ({ name: exercise.name || "", sets: String(exercise.sets ?? 4) }))
      : [],
  });
  const { saving, error, handleSubmit } = useFormSubmit(onSave, () => {
    const payload = {
      ...form,
      categories: form.categories.split(",").map((c) => c.trim()).filter(Boolean),
      durationMinutes: form.durationMinutes === "" ? undefined : Number(form.durationMinutes),
      exercises: form.exercises
        .map((exercise) => ({ name: exercise.name.trim(), sets: Number(exercise.sets) }))
        .filter((exercise) => exercise.name),
    };
    if (payload.durationMinutes === undefined) delete payload.durationMinutes;
    const order = normalizeOrder(form.order);
    if (order === undefined) delete payload.order;
    else payload.order = order;
    return payload;
  });

  function updateExercise(index, field, value) {
    setForm((current) => ({
      ...current,
      exercises: current.exercises.map((exercise, position) => position === index ? { ...exercise, [field]: value } : exercise),
    }));
  }

  function addExercise() {
    setForm((current) => ({ ...current, exercises: [...current.exercises, { name: "", sets: "4" }] }));
  }

  function removeExercise(index) {
    setForm((current) => ({ ...current, exercises: current.exercises.filter((_, position) => position !== index) }));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 bg-ink p-4">
      <input required className="input" placeholder="Título (ej: Día 1)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor={`routine-order-${initial?.id || "new"}`}>Orden / día</label>
          <input id={`routine-order-${initial?.id || "new"}`} type="number" min="1" step="1" className="input" placeholder="Automático si queda vacío" value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })} />
          <p className="mt-1 text-[10px] text-cream-muted">El día 1 es la vista previa gratis.</p>
        </div>
        <div>
          <label className="label" htmlFor={`routine-duration-${initial?.id || "new"}`}>Duración (min)</label>
          <input id={`routine-duration-${initial?.id || "new"}`} type="number" min="0" step="1" className="input" placeholder="Ej: 25" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
        </div>
      </div>
      <input className="input" placeholder="URL del video" value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} />
      <textarea className="input" rows={2} placeholder="Descripción de la clase" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        <input className="input" placeholder="Elementos (ej: Mancuernas)" value={form.equipment} onChange={(e) => setForm({ ...form, equipment: e.target.value })} />
        <input className="input" placeholder="Nivel" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} />
      </div>
      <input className="input" placeholder="Objetivo" value={form.objective} onChange={(e) => setForm({ ...form, objective: e.target.value })} />
      <input className="input" placeholder="Categorías separadas por coma" value={form.categories} onChange={(e) => setForm({ ...form, categories: e.target.value })} />

      <div className="rounded-2xl border border-ink-line bg-ink-raised/60 p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-coral">Ejercicios y series</p>
            <p className="mt-0.5 text-[10px] text-cream-muted">Se cargan automáticamente cuando la usuaria inicia el entreno.</p>
          </div>
          <button type="button" onClick={addExercise} className="btn-ghost shrink-0 !px-3 !py-1.5 text-xs">
            <Icon name="plus" size={14} /> Agregar
          </button>
        </div>
        {form.exercises.length === 0 && (
          <p className="mt-3 rounded-xl bg-ink-surface px-3 py-2 text-xs text-cream-muted">Sin ejercicios cargados. Agregá los que forman parte de este día.</p>
        )}
        <div className="mt-3 space-y-2">
          {form.exercises.map((exercise, index) => (
            <div key={index} className="grid grid-cols-[1fr_84px_34px] items-center gap-2">
              <input
                className="input !py-2 text-sm"
                maxLength={120}
                placeholder={`Ejercicio ${index + 1}`}
                aria-label={`Nombre del ejercicio ${index + 1}`}
                value={exercise.name}
                onChange={(e) => updateExercise(index, "name", e.target.value)}
              />
              <input
                type="number"
                min="1"
                max="20"
                step="1"
                className="input !py-2 text-center text-sm"
                aria-label={`Series del ejercicio ${index + 1}`}
                title="Cantidad de series"
                value={exercise.sets}
                onChange={(e) => updateExercise(index, "sets", e.target.value)}
              />
              <button type="button" onClick={() => removeExercise(index)} className="flex h-9 w-9 items-center justify-center rounded-xl text-cream-muted hover:bg-coral/10 hover:text-coral" aria-label={`Quitar ejercicio ${index + 1}`}>
                <Icon name="trash" size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl bg-coral/10 p-3 text-xs font-semibold text-coral-dim">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="btn-primary !py-2 text-sm">{saving ? "Guardando…" : "Guardar"}</button>
        <button type="button" onClick={onCancel} className="btn-ghost !py-2 text-sm">Cancelar</button>
      </div>
    </form>
  );
}
