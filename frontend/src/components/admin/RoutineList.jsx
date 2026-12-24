import { useState } from "react";
import api from "../../api/client";
import RoutineForm from "./RoutineForm";

function formErrorMessage(err, fallback) {
  return err?.response?.data?.error || fallback;
}

function RoutineRowAdmin({ routine, onRefresh }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [toggling, setToggling] = useState(false);
  const isActive = routine.isActive !== false;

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

  async function toggleActive() {
    if (toggling) return;
    setToggling(true);
    setError("");
    try {
      await api.put(`/admin/rutinas/${routine.id}`, { isActive: !isActive });
      await onRefresh();
    } catch (err) {
      setError(formErrorMessage(err, "No se pudo cambiar el estado de la rutina."));
    } finally {
      setToggling(false);
    }
  }

  if (editing) return <RoutineForm initial={routine} onSave={save} onCancel={() => setEditing(false)} />;

  const exerciseNames = (routine.exercises || []).map((exercise) => exercise.name).filter(Boolean);

  return (
    <div className={`rounded-xl bg-ink px-3 py-3 ${isActive ? "" : "opacity-75"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            <span>Día {routine.order} · {routine.title}</span>
            <span className={`badge ${isActive ? "border-moss/30 bg-moss/10 text-moss" : "border-cream/20 text-cream-muted"}`}>
              {isActive ? "Activa" : "Deshabilitada"}
            </span>
          </p>
          <p className="text-xs text-cream-muted">
            {routine.durationMinutes ? `${routine.durationMinutes} min · ` : ""}
            {exerciseNames.length} {exerciseNames.length === 1 ? "ejercicio" : "ejercicios"}
          </p>
          {exerciseNames.length > 0 && (
            <p className="mt-0.5 truncate text-[11px] text-cream-muted/80" title={exerciseNames.join(", ")}>
              {exerciseNames.slice(0, 4).join(", ")}{exerciseNames.length > 4 ? ` +${exerciseNames.length - 4}` : ""}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <button
            type="button"
            onClick={toggleActive}
            disabled={toggling}
            className={`btn-ghost !px-3 !py-1 text-xs ${isActive ? "" : "text-moss"}`}
          >
            {toggling ? "Guardando…" : isActive ? "Deshabilitar" : "Habilitar"}
          </button>
          <button type="button" onClick={duplicate} className="btn-ghost !px-3 !py-1 text-xs">Duplicar</button>
          <button type="button" onClick={() => setEditing(true)} className="btn-ghost !px-3 !py-1 text-xs">Editar</button>
          <button type="button" onClick={remove} className="btn-ghost !px-3 !py-1 text-xs text-coral">Borrar</button>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 rounded-xl bg-coral/10 p-2 text-xs font-semibold text-coral-dim">{error}</p>}
    </div>
  );
}

export default function RoutineList({ subPack, onRefresh }) {
  const [creatingRoutine, setCreatingRoutine] = useState(false);
  const [routineFormKey, setRoutineFormKey] = useState(0);
  const routines = subPack.routines || [];
  const nextRoutineOrder = Math.max(0, ...routines.map((routine) => Number(routine.order) || 0)) + 1;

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

  return (
    <div className="space-y-3">
      {routines.length === 0 && !creatingRoutine && (
        <p className="rounded-xl bg-ink px-3 py-3 text-xs text-cream-muted">Todavía no hay rutinas cargadas.</p>
      )}
      {routines.map((routine) => (
        <RoutineRowAdmin key={routine.id} routine={routine} onRefresh={onRefresh} />
      ))}
      {creatingRoutine ? (
        <RoutineForm
          key={routineFormKey}
          nextOrder={nextRoutineOrder}
          onSave={saveRoutine}
          onCancel={() => setCreatingRoutine(false)}
        />
      ) : (
        <button
          type="button"
          onClick={() => { setRoutineFormKey((value) => value + 1); setCreatingRoutine(true); }}
          className="btn-ghost !py-2 text-sm"
        >
          + Agregar rutina (día)
        </button>
      )}
    </div>
  );
}
