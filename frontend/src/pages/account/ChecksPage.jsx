import { useEffect, useRef, useState } from "react";
import api from "../../api/client";
import Icon from "../../components/Icon";
import { isMobileDevice, prepareCheckPhoto } from "../../utils/image";

function CheckPhoto({ check }) {
  const [src, setSrc] = useState("");
  const [status, setStatus] = useState(check.hasPhoto ? "loading" : "idle");
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!check.hasPhoto) {
      setSrc("");
      setStatus("idle");
      return undefined;
    }

    let cancelled = false;
    let objectUrl = "";
    let observer = null;

    async function load() {
      setStatus("loading");
      try {
        const res = await api.get(`/checks/${check.id}/photo`, { responseType: "blob" });
        if (cancelled) return;
        objectUrl = URL.createObjectURL(res.data);
        setSrc(objectUrl);
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    }

    const node = wrapperRef.current;
    if (node && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer.disconnect();
            observer = null;
            load();
          }
        },
        { rootMargin: "200px" }
      );
      observer.observe(node);
    } else {
      load();
    }

    return () => {
      cancelled = true;
      if (observer) observer.disconnect();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [check.id, check.hasPhoto]);

  if (!check.hasPhoto) {
    if (!check.photoUrl) return null;
    return (
      <img
        src={check.photoUrl}
        alt={`Foto del check de ${check.user?.name || "la clienta"}`}
        loading="lazy"
        decoding="async"
        className="mt-4 max-h-[520px] w-full rounded-2xl border border-ink-line bg-ink-raised/40 object-contain"
      />
    );
  }

  return (
    <div ref={wrapperRef} className="mt-4 overflow-hidden rounded-2xl border border-ink-line bg-ink-raised/40">
      {src ? (
        <img
          src={src}
          alt={`Foto del check de ${check.user?.name || "la clienta"}`}
          loading="lazy"
          decoding="async"
          className="max-h-[520px] w-full bg-ink-raised/40 object-contain"
        />
      ) : status === "error" ? (
        <p className="px-4 py-5 text-center text-xs text-cream-muted">No pudimos cargar la foto.</p>
      ) : (
        <div className="flex h-40 items-center justify-center text-xs text-cream-muted">Cargando foto…</div>
      )}
    </div>
  );
}

export default function ChecksPage() {
  const [tab, setTab] = useState("mios");
  const [mine, setMine] = useState([]);
  const [community, setCommunity] = useState([]);
  const [form, setForm] = useState({ note: "", visibility: "privado" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [isMobile] = useState(() => isMobileDevice());
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const cameraInputRef = useRef(null);
  const storageInputRef = useRef(null);

  useEffect(() => {
    api.get("/checks/mios").then((res) => setMine(res.data.checks)).catch(() => {});
    api.get("/checks/comunidad").then((res) => setCommunity(res.data.checks)).catch(() => {});
  }, []);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setPhotoError("");
    setPhotoLoading(true);
    try {
      const prepared = await prepareCheckPhoto(file);
      const previewUrl = URL.createObjectURL(prepared);
      setPhotoFile(prepared);
      setPhotoPreview(previewUrl);
    } catch (err) {
      setPhotoError(err.message || "No pudimos preparar la foto. Probá con otra imagen.");
    } finally {
      setPhotoLoading(false);
    }
  }

  function removePhoto() {
    setPhotoFile(null);
    setPhotoPreview("");
    setPhotoError("");
  }

  async function createCheck(event) {
    event.preventDefault();
    const note = form.note.trim();
    if (!note) {
      setError(
        form.visibility === "publico"
          ? "Escribí algo para compartir con la comunidad."
          : "Escribí algo para guardar tu check."
      );
      return;
    }
    setSaving(true);
    setError("");
    try {
      let payload = { ...form, note };
      if (photoFile) {
        payload = new FormData();
        payload.append("note", note);
        payload.append("visibility", form.visibility);
        payload.append("photo", photoFile, photoFile.name || "check.jpg");
      }
      const res = await api.post("/checks", payload);
      setMine((current) => [res.data.check, ...current]);
      if (form.visibility === "publico") {
        setCommunity((current) => [{ ...res.data.check, user: { name: "Vos" } }, ...current]);
      }
      setForm({ note: "", visibility: "privado" });
      setPhotoFile(null);
      setPhotoPreview("");
      setPhotoError("");
    } catch (err) {
      setError(err.response?.data?.error || "No pudimos publicar tu check. Probá de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  const visibleChecks = tab === "mios" ? mine : community;
  const photoBusy = photoLoading || saving;

  return (
    <div className="space-y-7">
      <header>
        <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-coral">Celebrar también es entrenar</p>
        <h1 className="mt-1 page-title">Mis checks</h1>
        <p className="mt-2 text-sm text-cream-muted">Dejá registro de cómo te fue y compartí tu logro si querés.</p>
      </header>

      <form onSubmit={createCheck} className="card animate-slide-up space-y-4 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="icon-chip"><Icon name="check" /></span>
          <p className="font-display text-lg font-bold">Hoy entrené. ¡Check!</p>
        </div>
        <label className="sr-only" htmlFor="check-note">¿Cómo te fue hoy?</label>
        <textarea
          id="check-note"
          className="input"
          rows={3}
          maxLength={255}
          placeholder="¿Cómo te fue hoy?"
          value={form.note}
          onChange={(event) => { setForm({ ...form, note: event.target.value }); setError(""); }}
        />
        <p className="-mt-2 text-right text-[11px] text-cream-muted">{form.note.length}/255</p>

        <div className="space-y-2.5">
          <p className="text-sm font-bold text-cream/80">Foto de ese momento <span className="font-normal text-cream-muted">(opcional)</span></p>
          <input
            ref={cameraInputRef}
            id="check-photo-camera"
            type="file"
            accept="image/*"
            capture="environment"
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
            onChange={handlePhotoChange}
          />
          <input
            ref={storageInputRef}
            id="check-photo-storage"
            type="file"
            accept="image/*"
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
            onChange={handlePhotoChange}
          />

          {photoPreview ? (
            <div className="relative overflow-hidden rounded-2xl border border-ink-line bg-black/20">
              <img
                src={photoPreview}
                alt="Vista previa de la foto del check"
                className="max-h-72 w-full bg-ink-raised/40 object-contain"
              />
              <button
                type="button"
                onClick={removePhoto}
                disabled={saving}
                className="absolute right-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-full bg-ink/85 px-3 py-2 text-xs font-bold text-cream shadow-card backdrop-blur transition-colors hover:bg-coral hover:text-white disabled:opacity-50"
              >
                <Icon name="x" size={14} />
                Quitar foto
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                {isMobile ? (
                  <>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      disabled={photoBusy}
                      className="btn-secondary !min-h-11 flex-1 !px-4 !py-2.5"
                    >
                      <Icon name="camera" size={18} />
                      {photoLoading ? "Preparando foto…" : "Abrir cámara"}
                    </button>
                    <button
                      type="button"
                      onClick={() => storageInputRef.current?.click()}
                      disabled={photoBusy}
                      className="btn-secondary !min-h-11 flex-1 !px-4 !py-2.5"
                    >
                      <Icon name="image" size={18} />
                      {photoLoading ? "Preparando foto…" : "Elegir de galería"}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => storageInputRef.current?.click()}
                    disabled={photoBusy}
                    className="btn-secondary !min-h-11 !px-4 !py-2.5"
                  >
                    <Icon name="image" size={18} />
                    {photoLoading ? "Preparando foto…" : "Subir imagen"}
                  </button>
                )}
              </div>
              <p className="text-xs text-cream-muted">
                {isMobile
                  ? "Opcional: sacá una foto en el momento o elegí una de tu galería."
                  : "Opcional: elegí una imagen desde tu dispositivo."}
              </p>
            </>
          )}

          {photoError && (
            <p role="alert" className="rounded-xl bg-coral/10 px-3 py-2 text-xs font-semibold text-coral-dim">{photoError}</p>
          )}
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex items-center gap-2 text-sm text-cream-muted">
            <input type="checkbox" className="h-4 w-4 accent-coral" checked={form.visibility === "publico"} onChange={(event) => { setForm({ ...form, visibility: event.target.checked ? "publico" : "privado" }); setError(""); }} />
            Compartir con la comunidad
          </label>
          <button type="submit" disabled={saving || photoLoading || !form.note.trim()} className="btn-primary !min-h-10 !px-5 !py-2">{saving ? "Publicando…" : "Publicar check"}</button>
        </div>
        {!form.note.trim() && !error && (
          <p className="rounded-xl bg-coral/10 px-3 py-2 text-xs font-semibold text-coral-dim">
            {form.visibility === "publico"
              ? "Para compartir en la comunidad, escribí primero un mensaje."
              : "Escribí un mensaje para guardar tu check."}
          </p>
        )}
        {error && <p role="alert" className="rounded-xl bg-coral/10 px-3 py-2 text-xs font-semibold text-coral-dim">{error}</p>}
      </form>

      <div className="flex gap-2">
        {["mios", "comunidad"].map((item) => (
          <button key={item} onClick={() => setTab(item)} aria-pressed={tab === item} className={`rounded-full px-5 py-2.5 text-xs font-bold transition-all duration-200 ${tab === item ? "bg-coral text-white shadow-card" : "border border-ink-line bg-ink-surface text-cream-muted hover:border-coral/40 hover:text-coral"}`}>
            {item === "mios" ? "Mis checks" : "Comunidad"}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visibleChecks.map((check, index) => (
          <article key={check.id} className="card animate-card-in p-5 shadow-none" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-coral/10 text-coral"><Icon name="user" size={17} /></span>
                <p className="font-display text-sm font-bold">{check.user?.name || "Vos"}</p>
              </div>
              <p className="text-xs text-cream-muted">{new Date(check.createdAt).toLocaleDateString("es-AR")}</p>
            </div>
            {check.note && <p className="mt-4 text-sm leading-relaxed text-cream-muted">{check.note}</p>}
            <CheckPhoto check={check} />
          </article>
        ))}
        {visibleChecks.length === 0 && <div className="card p-8 text-center text-sm text-cream-muted">Todavía no hay checks acá. El primero puede ser tuyo.</div>}
      </div>
    </div>
  );
}
