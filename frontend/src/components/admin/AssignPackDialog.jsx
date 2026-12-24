import { useCallback, useEffect, useRef, useState } from "react";
import api from "../../api/client";
import Icon from "../Icon";
import RoutineList from "./RoutineList";

function errorMessage(err, fallback) {
  return err?.response?.data?.error || fallback;
}

export default function AssignPackDialog({ client, requestId = null, initialView = "choice", onClose, onChanged }) {
  const [reloadToken, setReloadToken] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [packs, setPacks] = useState([]);
  const [plan, setPlan] = useState(null);
  const [view, setView] = useState("choice");
  const [selectedSubPackId, setSelectedSubPackId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const closeButtonRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    setError("");
    setSuccess("");
    setView("choice");
    setSelectedSubPackId("");
    Promise.all([
      api.get("/admin/packs"),
      api.get(`/admin/usuarios/${client.id}/plan-personalizado`),
    ])
      .then(([packsRes, planRes]) => {
        if (cancelled) return;
        setPacks((packsRes.data.packs || []).filter((pack) => !pack.isPersonalized));
        const loadedPlan = planRes.data.plan || null;
        setPlan(loadedPlan);
        if (initialView === "plan" && loadedPlan) setView("plan");
      })
      .catch((err) => {
        if (!cancelled) setLoadError(errorMessage(err, "No pudimos cargar los packs y el plan personalizado."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client.id, initialView, reloadToken]);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape" && !busy) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [busy, onClose]);

  const loadPlan = useCallback(async () => {
    try {
      const res = await api.get(`/admin/usuarios/${client.id}/plan-personalizado`);
      setPlan(res.data.plan || null);
    } catch (err) {
      setError(errorMessage(err, "No pudimos actualizar el plan personalizado."));
    }
  }, [client.id]);

  const packOptions = packs.filter((pack) => (pack.subPacks || []).length > 0);
  const subPack = plan?.subPacks?.[0] || null;
  const hasPlan = Boolean(plan && subPack);

  async function assignExistingPack() {
    if (!selectedSubPackId || busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await api.post("/admin/usuarios/toggle-pack", {
        userId: client.id,
        subPackId: selectedSubPackId,
        active: true,
      });
      if (requestId) {
        try {
          await api.put(`/admin/personalizados/${requestId}`, { status: "activo" });
        } catch {
          // La asignación del pack ya quedó hecha; el estado de la solicitud no bloquea.
        }
      }
      let chosenLabel = "";
      for (const pack of packs) {
        const match = (pack.subPacks || []).find((item) => item.id === selectedSubPackId);
        if (match) {
          chosenLabel = `${pack.name} · ${match.name}`;
          break;
        }
      }
      setSuccess(`Pack asignado a ${client.name}${chosenLabel ? `: ${chosenLabel}` : ""}.`);
      onChanged?.();
    } catch (err) {
      setError(errorMessage(err, "No pudimos asignar el pack."));
    } finally {
      setBusy(false);
    }
  }

  async function assignOrCreatePlan() {
    if (busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const res = await api.post(
        `/admin/usuarios/${client.id}/plan-personalizado`,
        requestId ? { requestId } : {}
      );
      setPlan(res.data.plan || null);
      setView("plan");
      setSuccess(
        res.data.created
          ? `Plan personalizado creado y asignado a ${client.name}.`
          : `Plan personalizado de ${client.name} activado.`
      );
      onChanged?.();
    } catch (err) {
      setError(errorMessage(err, "No pudimos preparar el plan personalizado."));
    } finally {
      setBusy(false);
    }
  }

  function goBack() {
    if (busy) return;
    setView("choice");
    setError("");
    setSuccess("");
  }

  const title = view === "plan"
    ? `Plan personalizado de ${client.name}`
    : view === "existing"
      ? "Elegir un pack existente"
      : `Asignar pack a ${client.name}`;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end justify-center bg-ink/80 backdrop-blur-sm animate-fade-in sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-pack-title"
      onClick={() => !busy && onClose()}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-[28px] border border-ink-line bg-ink-surface text-cream shadow-float animate-slide-up sm:rounded-[28px]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink-line p-4 sm:p-5">
          <div className="flex min-w-0 items-start gap-2">
            {view !== "choice" && (
              <button
                type="button"
                onClick={goBack}
                disabled={busy}
                aria-label="Volver a las opciones"
                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink-line text-cream-muted transition-colors hover:border-coral/40 hover:text-coral disabled:opacity-50"
              >
                <Icon name="arrow-left" size={17} />
              </button>
            )}
            <div className="min-w-0">
              <h2 id="assign-pack-title" className="font-display text-xl font-extrabold">{title}</h2>
              <p className="mt-0.5 truncate text-xs text-cream-muted">{client.email}</p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Cerrar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-ink-line text-cream-muted transition-colors hover:border-coral/40 hover:text-coral disabled:opacity-50"
          >
            <Icon name="x" size={17} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {error && <p role="alert" className="mb-4 rounded-2xl bg-coral/10 p-3 text-sm font-semibold text-coral-dim">{error}</p>}
          {success && <p role="status" className="mb-4 rounded-2xl bg-moss/10 p-3 text-sm font-semibold text-moss">{success}</p>}

          {loading && <p className="py-8 text-center text-sm text-cream-muted">Cargando packs y plan personalizado…</p>}

          {!loading && loadError && (
            <div className="py-6 text-center">
              <p role="alert" className="text-sm font-semibold text-coral-dim">{loadError}</p>
              <div className="mt-4 flex justify-center gap-2">
                <button type="button" onClick={() => setReloadToken((value) => value + 1)} className="btn-secondary !py-2 text-sm">Reintentar</button>
                <button type="button" onClick={onClose} className="btn-ghost !py-2 text-sm">Cerrar</button>
              </div>
            </div>
          )}

          {!loading && !loadError && view === "choice" && (
            <div>
              <p className="text-sm leading-relaxed text-cream-muted">
                ¿Qué querés hacer con {client.name}? La acción se aplica en este momento.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => { setView("existing"); setError(""); setSuccess(""); }}
                  className="rounded-2xl border border-ink-line bg-ink p-4 text-left transition-all hover:border-coral/40 hover:bg-coral/5 active:scale-[0.99]"
                >
                  <span className="icon-chip"><Icon name="pack" size={18} /></span>
                  <p className="mt-3 font-display text-base font-extrabold">Asignar un pack existente</p>
                  <p className="mt-1 text-xs leading-relaxed text-cream-muted">
                    Elegí un pack y una versión ya creados y activalo para esta clienta.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={assignOrCreatePlan}
                  disabled={busy}
                  className="rounded-2xl border border-ink-line bg-ink p-4 text-left transition-all hover:border-coral/40 hover:bg-coral/5 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60"
                >
                  <span className="icon-chip"><Icon name={hasPlan ? "settings" : "plus"} size={18} /></span>
                  <p className="mt-3 font-display text-base font-extrabold">
                    {busy ? "Preparando plan…" : hasPlan ? "Administrar plan personalizado" : "Crear un plan personalizado"}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-cream-muted">
                    {hasPlan
                      ? `Ya tiene su pack privado "${plan.name}". Lo activamos y podés cargar o editar sus rutinas.`
                      : `Creamos un pack privado con el nombre de ${client.name} para cargarle rutinas activas o deshabilitadas.`}
                  </p>
                </button>
              </div>
            </div>
          )}

          {!loading && !loadError && view === "existing" && (
            <div className="space-y-4">
              {packOptions.length === 0 ? (
                <p className="rounded-2xl bg-ink p-4 text-sm text-cream-muted">
                  Todavía no hay packs con versiones cargadas. Volvé atrás y creá un plan personalizado.
                </p>
              ) : (
                <>
                  <div>
                    <label className="label" htmlFor="assign-existing-pack">Pack y versión</label>
                    <select
                      id="assign-existing-pack"
                      className="input"
                      value={selectedSubPackId}
                      onChange={(event) => {
                        setSelectedSubPackId(event.target.value);
                        setSuccess("");
                        setError("");
                      }}
                    >
                      <option value="">Elegí una versión…</option>
                      {packOptions.map((pack) => (
                        <optgroup key={pack.id} label={`${pack.name}${pack.isPublished ? "" : " (borrador)"}`}>
                          {(pack.subPacks || []).map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} · {item.level} · {item.daysPerWeek} días/sem
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button type="button" onClick={goBack} disabled={busy} className="btn-secondary !py-2 text-sm">Volver</button>
                    <button
                      type="button"
                      onClick={assignExistingPack}
                      disabled={!selectedSubPackId || busy}
                      className="btn-primary !py-2 text-sm"
                    >
                      <Icon name="check" size={16} /> {busy ? "Asignando…" : "Asignar pack"}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {!loading && !loadError && view === "plan" && hasPlan && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-ink-line bg-ink p-4">
                <p className="font-display text-lg font-extrabold">{plan.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-cream-muted">
                  {client.name} · {subPack.name} · {subPack.routines?.length || 0} {(subPack.routines?.length || 0) === 1 ? "rutina" : "rutinas"}.
                  Las rutinas deshabilitadas no se muestran en su cuenta.
                </p>
              </div>
              <RoutineList subPack={subPack} onRefresh={loadPlan} />
              <div className="flex justify-end border-t border-ink-line pt-4">
                <button type="button" onClick={onClose} className="btn-primary !py-2 text-sm">Listo</button>
              </div>
            </div>
          )}

          {!loading && !loadError && view === "plan" && !hasPlan && (
            <div className="py-6 text-center text-sm text-cream-muted">
              No pudimos encontrar el plan personalizado. Volvé atrás e intentá de nuevo.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
