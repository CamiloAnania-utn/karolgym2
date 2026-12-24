import { useEffect, useState } from "react";
import api from "../../api/client";
import Icon from "../../components/Icon";

const BASE_CATEGORIES = ["Tecnica", "Movilidad", "CORE", "Running", "Caminatas", "Otros"];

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

export default function AdminFreeContentPage() {
  const [items, setItems] = useState([]);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loadError, setLoadError] = useState("");

  async function refresh() {
    try {
      const res = await api.get("/admin/contenido-gratis");
      setItems(res.data.items || []);
      setLoadError("");
    } catch (err) {
      setLoadError(err.response?.data?.error || "No pudimos cargar el contenido gratuito.");
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  async function create(data) {
    await api.post("/admin/contenido-gratis", data);
    setCreating(false);
    await refresh();
  }

  async function update(id, data) {
    await api.put(`/admin/contenido-gratis/${id}`, data);
    setEditingId(null);
    await refresh();
  }

  async function remove(id) {
    if (!confirm("¿Borrar este contenido?")) return;
    await api.delete(`/admin/contenido-gratis/${id}`);
    await refresh();
  }

  const categories = uniqueCategories([
    ...BASE_CATEGORIES,
    ...items.map((item) => item.category),
  ]);

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-display font-extrabold text-3xl">Contenido gratis</h1>
        <button onClick={() => { setCreating((v) => !v); setEditingId(null); }} className="btn-primary">
          <Icon name={creating ? "chevron-down" : "plus"} size={17} /> Agregar
        </button>
      </div>

      {loadError && <p role="alert" className="mb-4 rounded-2xl bg-coral/10 p-4 text-sm font-semibold text-coral-dim">{loadError}</p>}

      {creating && (
        <div className="card p-5 mb-6">
          <ItemForm categories={categories} onSave={create} onCancel={() => setCreating(false)} />
        </div>
      )}

      <div className="space-y-3">
        {items.map((item) =>
          editingId === item.id ? (
            <div key={item.id} className="card p-5">
              <ItemForm
                initial={item}
                categories={categories}
                onSave={(data) => update(item.id, data)}
                onCancel={() => setEditingId(null)}
              />
            </div>
          ) : (
            <div key={item.id} className="card p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-semibold">{item.title}</p>
                <p className="text-xs text-cream-muted">{item.category}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => { setCreating(false); setEditingId(item.id); }} className="btn-ghost !px-3 !py-1.5 text-xs">Editar</button>
                <button onClick={() => remove(item.id)} className="btn-ghost !px-3 !py-1.5 text-xs text-coral">Borrar</button>
              </div>
            </div>
          )
        )}
        {items.length === 0 && <p className="text-cream-muted">Todavía no hay contenido gratuito cargado.</p>}
      </div>
    </div>
  );
}

function ItemForm({ initial, categories, onSave, onCancel }) {
  const isNew = !initial;
  const defaultCategory = initial?.category || categories[0] || BASE_CATEGORIES[0];
  const [title, setTitle] = useState(initial?.title || "");
  const [category, setCategory] = useState(defaultCategory);
  const [customMode, setCustomMode] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    const cleanTitle = title.trim();
    const finalCategory = customMode ? newCategory.trim() : category.trim();
    const cleanVideo = videoUrl.trim();
    if (!cleanTitle) {
      setError("Ingresá un título.");
      return;
    }
    if (!finalCategory) {
      setError("Elegí un tipo de ejercicio o agregá uno nuevo.");
      return;
    }
    if (!cleanVideo) {
      setError("Ingresá la URL del video de YouTube Shorts.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave({
        title: cleanTitle,
        category: finalCategory,
        videoUrl: cleanVideo,
        description: description.trim(),
      });
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo guardar. Revisá los datos e intentá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="animate-slide-up space-y-4">
      <div>
        <label className="label !mb-1.5" htmlFor="free-title">Título</label>
        <input
          id="free-title"
          required
          maxLength={160}
          className="input"
          placeholder="Título"
          value={title}
          onChange={(event) => {
            setError("");
            setTitle(event.target.value);
          }}
        />
      </div>

      <div>
        <label className="label !mb-1.5" htmlFor="free-category">Tipo de ejercicio</label>
        <select
          id="free-category"
          className="input"
          value={customMode ? "__new__" : category}
          onChange={(event) => {
            setError("");
            const value = event.target.value;
            if (value === "__new__") {
              setCustomMode(true);
              setNewCategory("");
            } else {
              setCustomMode(false);
              setCategory(value);
            }
          }}
        >
          {categories.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
          <option value="__new__">+ Agregar nuevo tipo…</option>
        </select>
        {customMode && (
          <div className="mt-2 flex items-center gap-2 animate-fade-in">
            <input
              required
              maxLength={60}
              className="input"
              placeholder="Ej: Pilates, Fuerza, Funcional…"
              aria-label="Nuevo tipo de ejercicio"
              value={newCategory}
              onChange={(event) => {
                setError("");
                setNewCategory(event.target.value);
              }}
            />
            <button
              type="button"
              onClick={() => {
                setCustomMode(false);
                setNewCategory("");
              }}
              aria-label="Cancelar nuevo tipo"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-ink-line text-cream-muted transition-colors hover:border-coral/40 hover:text-coral"
            >
              <Icon name="x" size={15} />
            </button>
          </div>
        )}
      </div>

      <div>
        <label className="label !mb-1.5" htmlFor="free-video-url">URL del video de YouTube Shorts</label>
        <input
          id="free-video-url"
          required
          type="url"
          inputMode="url"
          className="input"
          placeholder="https://www.youtube.com/shorts/..."
          value={videoUrl}
          onChange={(event) => {
            setError("");
            setVideoUrl(event.target.value);
          }}
        />
        <p className="mt-1.5 text-[11px] text-cream-muted">
          Se guarda automáticamente como link de YouTube Shorts. También acepta youtube.com/watch o youtu.be.
        </p>
      </div>

      <div>
        <label className="label !mb-1.5" htmlFor="free-description">Descripción</label>
        <textarea
          id="free-description"
          rows={3}
          className="input resize-y"
          placeholder="Descripción (opcional)"
          value={description}
          onChange={(event) => {
            setError("");
            setDescription(event.target.value);
          }}
        />
      </div>

      {error && <p role="alert" className="animate-fade-in rounded-xl bg-coral/10 p-3 text-xs font-semibold text-coral-dim">{error}</p>}

      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={saving} className="btn-primary !py-2 text-sm">
          {saving ? "Guardando…" : isNew ? "Agregar" : "Guardar cambios"}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className="btn-ghost !py-2 text-sm">Cancelar</button>
      </div>
    </form>
  );
}
