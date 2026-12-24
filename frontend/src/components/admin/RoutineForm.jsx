import { useEffect, useRef, useState } from "react";
import Icon from "../Icon";
import {
  EQUIPMENT_OPTIONS,
  EXERCISE_CATEGORIES,
  LEVEL_OPTIONS,
  OBJECTIVE_OPTIONS,
  RECOMMENDED_EXERCISES,
} from "../../utils/exerciseCatalog";

function normalizeText(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function formErrorMessage(err, fallback) {
  return err?.response?.data?.error || fallback;
}

function parseEquipment(value) {
  const text = String(value || "").trim();
  if (!text) return [];
  const tokens = text.split(/\s*\+\s*/).map((token) => token.trim()).filter(Boolean);
  const result = [];
  for (const token of tokens) {
    if (normalizeText(token) === "sin elementos") return ["Sin elementos"];
    const preset = EQUIPMENT_OPTIONS.find((option) => normalizeText(option) === normalizeText(token));
    const item = preset || token;
    if (!result.some((existing) => normalizeText(existing) === normalizeText(item))) {
      result.push(item);
    }
  }
  return result;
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

function SingleChipGroup({ options, value, onChange, allowCustom = true, customPlaceholder = "Personalizado" }) {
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
              aria-label={active ? `Quitar ${option}` : option}
              title={active ? "Tocá para quitar" : undefined}
              onClick={() => {
                setCustomMode(false);
                onChange(active ? "" : option);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all duration-200 active:scale-95 ${
                active
                  ? "border-coral bg-coral text-white shadow-sm"
                  : "border-ink-line bg-ink-surface text-cream-muted hover:border-coral/40 hover:text-coral"
              }`}
            >
              {option}
              {active && <Icon name="x" size={11} />}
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
                if (!isPreset) onChange("");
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
        <div className="mt-2 flex items-center gap-2 animate-fade-in">
          <input
            className="input !py-2 text-sm"
            aria-label={customPlaceholder}
            placeholder={customPlaceholder}
            value={isPreset ? "" : value}
            onChange={(event) => onChange(event.target.value)}
          />
          {!isPreset && value && (
            <button
              type="button"
              onClick={() => {
                setCustomMode(false);
                onChange("");
              }}
              aria-label="Borrar valor personalizado"
              title="Borrar"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-ink-line text-cream-muted transition-colors hover:border-coral/40 hover:text-coral"
            >
              <Icon name="x" size={15} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function MultiChipGroup({ options, selected, onChange, allowCustom = true, customPlaceholder = "Elementos personalizados" }) {
  const [customMode, setCustomMode] = useState(false);
  const [customValue, setCustomValue] = useState("");
  const [customError, setCustomError] = useState("");
  const hasNone = selected.includes("Sin elementos");
  const customSelected = selected.filter((item) => !options.includes(item));

  function toggleOption(option) {
    setCustomError("");
    if (option === "Sin elementos") {
      onChange(hasNone ? [] : ["Sin elementos"]);
      return;
    }
    const withoutNone = selected.filter((item) => item !== "Sin elementos");
    const active = withoutNone.includes(option);
    onChange(active ? withoutNone.filter((item) => item !== option) : [...withoutNone, option]);
  }

  function addCustom() {
    const value = customValue.trim();
    if (!value) return;
    if (value.length > 60) {
      setCustomError("El elemento no puede superar los 60 caracteres.");
      return;
    }
    if (selected.some((item) => normalizeText(item) === normalizeText(value))) {
      setCustomError("Ese elemento ya está agregado.");
      return;
    }
    onChange([...selected.filter((item) => item !== "Sin elementos"), value]);
    setCustomValue("");
    setCustomMode(false);
    setCustomError("");
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option === "Sin elementos" ? hasNone : !hasNone && selected.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              aria-label={active ? `Quitar ${option}` : option}
              title={active ? "Tocá para quitar" : undefined}
              onClick={() => toggleOption(option)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all duration-200 active:scale-95 ${
                active
                  ? "border-coral bg-coral text-white shadow-sm"
                  : "border-ink-line bg-ink-surface text-cream-muted hover:border-coral/40 hover:text-coral"
              }`}
            >
              {option}
              {active && option !== "Sin elementos" && <Icon name="x" size={11} />}
            </button>
          );
        })}
        {customSelected.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed="true"
            aria-label={`Quitar ${item}`}
            title="Tocá para quitar"
            onClick={() => onChange(selected.filter((current) => current !== item))}
            className="inline-flex items-center gap-1.5 rounded-full border border-coral bg-coral px-3 py-1.5 text-xs font-bold text-white shadow-sm transition-all duration-200 active:scale-95"
          >
            {item}
            <Icon name="x" size={11} />
          </button>
        ))}
        {allowCustom && (
          <button
            type="button"
            aria-pressed={customMode}
            onClick={() => {
              setCustomMode((current) => !current);
              setCustomError("");
              setCustomValue("");
            }}
            className={`rounded-full border border-dashed px-3 py-1.5 text-xs font-bold transition-all duration-200 active:scale-95 ${
              customMode
                ? "border-coral text-coral"
                : "border-ink-line text-cream-muted hover:border-coral/40 hover:text-coral"
            }`}
          >
            + Otro
          </button>
        )}
      </div>
      {customMode && (
        <div className="mt-2 animate-fade-in">
          <div className="flex items-center gap-2">
            <input
              className="input flex-1 !py-2 text-sm"
              maxLength={60}
              aria-label={customPlaceholder}
              placeholder={customPlaceholder}
              value={customValue}
              onChange={(event) => {
                setCustomError("");
                setCustomValue(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addCustom();
                }
              }}
            />
            <button
              type="button"
              onClick={addCustom}
              disabled={!customValue.trim()}
              className="btn-secondary !min-h-0 shrink-0 !rounded-2xl !px-3 !py-2 text-xs"
            >
              <Icon name="plus" size={14} /> Agregar
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomMode(false);
                setCustomValue("");
                setCustomError("");
              }}
              aria-label="Cerrar elemento personalizado"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-ink-line text-cream-muted transition-colors hover:border-coral/40 hover:text-coral"
            >
              <Icon name="x" size={15} />
            </button>
          </div>
          {customError && <p role="alert" className="mt-2 text-xs font-semibold text-coral-dim">{customError}</p>}
        </div>
      )}
    </div>
  );
}

export default function RoutineForm({ initial, nextOrder, onSave, onCancel }) {
  const isNew = !initial;
  const suggestedOrder = Number.isFinite(Number(nextOrder)) && Number(nextOrder) > 0 ? Number(nextOrder) : "";
  const suggestedTitle = suggestedOrder ? `Día ${suggestedOrder}` : "Día 1";
  const exerciseKeyCounter = useRef(0);
  const listRef = useRef(null);
  const dragRef = useRef(null);
  const makeExerciseKey = () => {
    exerciseKeyCounter.current += 1;
    return `exercise-${exerciseKeyCounter.current}`;
  };

  const [customError, setCustomError] = useState("");
  const [draggingKey, setDraggingKey] = useState(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [dragTargetIndex, setDragTargetIndex] = useState(null);
  const [dragSettling, setDragSettling] = useState(false);
  const [form, setForm] = useState(() => ({
    title: initial?.title || suggestedTitle,
    equipment: parseEquipment(isNew ? "Mancuernas + colchoneta" : initial?.equipment),
    level: isNew ? "Inicial" : (initial?.level || ""),
    objective: isNew ? "Full Body" : (initial?.objective || ""),
    exercises: Array.isArray(initial?.exercises)
      ? initial.exercises.map((exercise) => ({
          _key: makeExerciseKey(),
          name: exercise.name || "",
          sets: Number(exercise.sets) || 4,
          videoUrl: exercise.videoUrl || "",
        }))
      : [],
    exerciseCategory: "Todos",
    customName: "",
    customSets: 3,
  }));
  const { saving, error, handleSubmit } = useFormSubmit(onSave, () => ({
    title: form.title.trim() || suggestedTitle,
    equipment: form.equipment.join(" + "),
    level: form.level.trim(),
    objective: form.objective.trim(),
    exercises: form.exercises.map((exercise) => ({
      name: exercise.name.trim(),
      sets: Number(exercise.sets),
      ...(exercise.videoUrl?.trim() ? { videoUrl: exercise.videoUrl.trim() } : {}),
    })),
  }));

  function clearDragListeners() {
    const drag = dragRef.current;
    if (!drag) return;
    window.removeEventListener("pointermove", drag.onMove);
    window.removeEventListener("pointerup", drag.onEnd);
    window.removeEventListener("pointercancel", drag.onEnd);
    try {
      drag.captureTarget?.releasePointerCapture?.(drag.pointerId);
    } catch {
      // El puntero pudo liberarse solo.
    }
    document.body.style.userSelect = "";
    document.body.style.webkitUserSelect = "";
    if (document.body.style.cursor === "grabbing") document.body.style.cursor = "";
  }

  function cancelDrag() {
    clearDragListeners();
    dragRef.current = null;
    setDraggingKey(null);
    setDragTargetIndex(null);
    setDragOffset(0);
    setDragSettling(false);
  }

  useEffect(() => () => clearDragListeners(), []);

  // Evita que las filas animen su transform mientras se reacomoda el DOM al soltar.
  useEffect(() => {
    if (!dragSettling) return undefined;
    let secondFrame = null;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => setDragSettling(false));
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      if (secondFrame !== null) window.cancelAnimationFrame(secondFrame);
    };
  }, [dragSettling]);

  function reorderExercise(fromIndex, toIndex) {
    setForm((current) => {
      if (toIndex < 0 || toIndex >= current.exercises.length || fromIndex === toIndex) return current;
      const next = [...current.exercises];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return current;
      next.splice(toIndex, 0, moved);
      return { ...current, exercises: next };
    });
  }

  function startExerciseDrag(event, index, exercise) {
    if (event.button !== undefined && event.button !== 0) return;
    if (form.exercises.length < 2) return;
    const list = listRef.current;
    if (!list) return;
    const rows = Array.from(list.children);
    if (rows.length !== form.exercises.length) return;
    event.preventDefault();

    const rects = rows.map((row) => {
      const rect = row.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, height: rect.height, center: rect.top + rect.height / 2 };
    });
    const gap = rows.length > 1 ? Math.max(0, rects[1].top - rects[0].bottom) : 8;
    const handle = event.currentTarget;
    const drag = {
      pointerId: event.pointerId,
      captureTarget: handle,
      fromIndex: index,
      targetIndex: index,
      startY: event.clientY,
      rects,
      gap,
      rowHeight: rects[index]?.height || rows[index]?.offsetHeight || 0,
      onMove: null,
      onEnd: null,
    };

    drag.onMove = (moveEvent) => {
      if (moveEvent.pointerId !== drag.pointerId) return;
      if (moveEvent.cancelable) moveEvent.preventDefault();
      const deltaY = moveEvent.clientY - drag.startY;
      setDragOffset(deltaY);
      const draggedCenter = drag.rects[drag.fromIndex].center + deltaY;
      let target = drag.fromIndex;
      for (let i = 0; i < drag.rects.length; i += 1) {
        if (i === drag.fromIndex) continue;
        if (i < drag.fromIndex && draggedCenter < drag.rects[i].center) {
          target = Math.min(target, i);
        } else if (i > drag.fromIndex && draggedCenter > drag.rects[i].center) {
          target = Math.max(target, i);
        }
      }
      if (target !== drag.targetIndex) {
        drag.targetIndex = target;
        setDragTargetIndex(target);
      }
    };

    drag.onEnd = (endEvent) => {
      if (endEvent.pointerId !== drag.pointerId) return;
      if (endEvent.type === "pointercancel") {
        cancelDrag();
        return;
      }
      const { fromIndex, targetIndex } = drag;
      clearDragListeners();
      dragRef.current = null;
      const moved = fromIndex !== targetIndex;
      if (moved) setDragSettling(true);
      setDraggingKey(null);
      setDragTargetIndex(null);
      setDragOffset(0);
      if (moved) reorderExercise(fromIndex, targetIndex);
    };

    dragRef.current = drag;
    try {
      handle.setPointerCapture?.(event.pointerId);
    } catch {
      // Sin captura igual funcionan los listeners de window.
    }
    window.addEventListener("pointermove", drag.onMove, { passive: false });
    window.addEventListener("pointerup", drag.onEnd);
    window.addEventListener("pointercancel", drag.onEnd);
    document.body.style.userSelect = "none";
    document.body.style.webkitUserSelect = "none";
    document.body.style.cursor = "grabbing";
    setDraggingKey(exercise._key);
    setDragTargetIndex(index);
    setDragOffset(0);
  }

  function toggleRecommended(exercise) {
    setCustomError("");
    setForm((current) => {
      const key = normalizeText(exercise.name);
      const alreadyAdded = current.exercises.some((item) => normalizeText(item.name) === key);
      if (alreadyAdded) {
        return {
          ...current,
          exercises: current.exercises.filter((item) => normalizeText(item.name) !== key),
        };
      }
      return {
        ...current,
        exercises: [...current.exercises, { _key: makeExerciseKey(), name: exercise.name, sets: exercise.sets }],
      };
    });
  }

  function changeSets(index, delta) {
    setForm((current) => ({
      ...current,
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
      exercises: current.exercises.map((exercise, position) => (
        position === index ? { ...exercise, videoUrl: value } : exercise
      )),
    }));
  }

  function removeExercise(index) {
    setForm((current) => ({
      ...current,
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
      customName: "",
      exercises: [...current.exercises, { _key: makeExerciseKey(), name, sets }],
    }));
  }

  const totalSets = form.exercises.reduce((total, exercise) => total + (Number(exercise.sets) || 0), 0);
  const selectedNames = new Set(form.exercises.map((exercise) => normalizeText(exercise.name)));
  const visibleRecommended = RECOMMENDED_EXERCISES
    .filter((exercise) => form.exerciseCategory === "Todos" || exercise.category === form.exerciseCategory)
    .slice()
    .sort((a, b) => {
      const categoryDiff = EXERCISE_CATEGORIES.indexOf(a.category) - EXERCISE_CATEGORIES.indexOf(b.category);
      if (categoryDiff !== 0) return categoryDiff;
      return a.name.localeCompare(b.name, "es", { sensitivity: "base" });
    });
  const recommendedGroups = form.exerciseCategory === "Todos"
    ? EXERCISE_CATEGORIES.map((category) => ({
        category,
        exercises: visibleRecommended.filter((exercise) => exercise.category === category),
      })).filter((group) => group.exercises.length > 0)
    : [{ category: form.exerciseCategory, exercises: visibleRecommended }];

  const draggingIndex = draggingKey
    ? form.exercises.findIndex((exercise) => exercise._key === draggingKey)
    : -1;
  const dragRowHeight = dragRef.current?.rowHeight || 0;
  const dragGap = dragRef.current?.gap ?? 8;

  function renderRecommendedExercise(exercise) {
    const active = selectedNames.has(normalizeText(exercise.name));
    return (
      <button
        key={exercise.name}
        type="button"
        aria-pressed={active}
        title={`${exercise.name}: ${exercise.sets} ${exercise.sets === 1 ? "serie sugerida" : "series sugeridas"}`}
        onClick={() => toggleRecommended(exercise)}
        className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all duration-200 active:scale-[0.98] ${
          active
            ? "border-coral bg-coral/10 text-coral"
            : "border-ink-line bg-ink-surface text-cream hover:border-coral/40 hover:bg-coral/5"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors ${
            active ? "bg-coral text-white" : "bg-ink-raised text-cream-muted"
          }`}>
            <Icon name={active ? "check" : "plus"} size={11} />
          </span>
          <span className="truncate">{exercise.name}</span>
        </span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
          active ? "bg-coral text-white" : "bg-ink-raised text-cream-muted"
        }`}>
          {exercise.sets}
        </span>
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="animate-slide-up space-y-4 rounded-2xl border border-ink-line bg-ink p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-extrabold">{isNew ? `Nueva rutina · ${form.title || suggestedTitle}` : `Editar ${initial.title}`}</p>
          <p className="mt-0.5 text-xs text-cream-muted">Armá la lista con los ejercicios recomendados o agregá uno nuevo.</p>
        </div>
        <label className="w-full sm:w-52">
          <span className="label !mb-1 text-xs">Título del día</span>
          <input
            required
            className="input !py-2 text-sm"
            placeholder="Ej: Día 1"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
          />
        </label>
      </div>

      <section className="rounded-2xl border border-ink-line bg-ink-raised/60 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-coral">Ejercicios y series</p>
            <p className="mt-0.5 text-[10px] text-cream-muted">
              Se precargan en el modo entreno de la usuaria.
              {form.exercises.length > 1 ? " Arrastrá el ícono de puntos para cambiar el orden." : ""}
            </p>
          </div>
          <span className="badge border-ink-line bg-ink-surface text-cream-muted">
            {form.exercises.length} {form.exercises.length === 1 ? "ejercicio" : "ejercicios"} · {totalSets} series
          </span>
        </div>

        {form.exercises.length === 0 ? (
          <p className="mt-3 rounded-xl bg-ink-surface px-3 py-2 text-xs text-cream-muted">
            Todavía no hay ejercicios. Elegí ejercicios recomendados abajo o agregá uno nuevo.
          </p>
        ) : (
          <ol ref={listRef} className={`mt-3 space-y-2 ${draggingIndex !== -1 ? "select-none" : ""}`}>
            {form.exercises.map((exercise, index) => {
              const isDragging = index === draggingIndex;
              let shiftY = 0;
              if (!isDragging && draggingIndex !== -1 && dragTargetIndex !== null) {
                if (draggingIndex < dragTargetIndex && index > draggingIndex && index <= dragTargetIndex) {
                  shiftY = -(dragRowHeight + dragGap);
                } else if (dragTargetIndex < draggingIndex && index >= dragTargetIndex && index < draggingIndex) {
                  shiftY = dragRowHeight + dragGap;
                }
              }
              const rowStyle = isDragging
                ? {
                    transform: `translate3d(0, ${dragOffset}px, 0) scale(1.015)`,
                    transition: "none",
                    zIndex: 40,
                    position: "relative",
                  }
                : {
                    transform: shiftY ? `translate3d(0, ${shiftY}px, 0)` : undefined,
                    transition: dragSettling ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                    zIndex: 0,
                  };
              return (
                <li
                  key={exercise._key}
                  style={rowStyle}
                  className={`animate-pop-in rounded-2xl border px-3 py-2 will-change-transform ${
                    isDragging
                      ? "border-coral/50 bg-ink-surface shadow-float"
                      : "border-ink-line bg-ink-surface"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={form.exercises.length < 2}
                        onPointerDown={(event) => startExerciseDrag(event, index, exercise)}
                        onKeyDown={(event) => {
                          if (event.key === "ArrowUp") {
                            event.preventDefault();
                            reorderExercise(index, index - 1);
                          } else if (event.key === "ArrowDown") {
                            event.preventDefault();
                            reorderExercise(index, index + 1);
                          }
                        }}
                        aria-label={`Reordenar ${exercise.name}. Arrastrá desde acá o usá las flechas arriba y abajo.`}
                        title="Arrastrá para cambiar el orden"
                        className={`flex h-7 w-7 shrink-0 touch-none select-none items-center justify-center rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral disabled:cursor-default disabled:opacity-35 ${
                          isDragging
                            ? "cursor-grabbing text-coral"
                            : "cursor-grab text-cream-muted hover:bg-ink-raised hover:text-coral"
                        }`}
                      >
                        <Icon name="grip" size={16} />
                      </button>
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
              );
            })}
          </ol>
        )}

        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-cream/80">Ejercicios recomendados</p>
            <p className="text-[10px] text-cream-muted">Tocá para agregar o quitar. El número indica las series sugeridas.</p>
          </div>
          <div className="-mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {["Todos", ...EXERCISE_CATEGORIES].map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={form.exerciseCategory === category}
                onClick={() => setForm((current) => ({ ...current, exerciseCategory: category }))}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold transition-all duration-200 active:scale-95 ${
                  form.exerciseCategory === category
                    ? "bg-coral text-white"
                    : "border border-ink-line bg-ink-surface text-cream-muted hover:border-coral/40 hover:text-coral"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-3">
            {recommendedGroups.map((group) => (
              <div key={group.category}>
                {form.exerciseCategory === "Todos" && (
                  <p className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-cream-muted">
                    {group.category}
                    <span className="h-px flex-1 bg-ink-line" />
                  </p>
                )}
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {group.exercises.map(renderRecommendedExercise)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 border-t border-ink-line pt-3">
          <p className="text-xs font-bold text-cream/80">Agregar ejercicio nuevo</p>
          <div className="mt-2 grid grid-cols-[1fr_74px_auto] gap-2">
            <input
              className="input !py-2 text-sm"
              maxLength={120}
              placeholder="Nombre del ejercicio"
              aria-label="Nombre del ejercicio nuevo"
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
              aria-label="Series del ejercicio nuevo"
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
          <p className="label !mb-1.5">Nivel</p>
          <SingleChipGroup
            options={LEVEL_OPTIONS}
            value={form.level}
            onChange={(value) => setForm({ ...form, level: value })}
            customPlaceholder="Nivel personalizado"
          />
        </div>
        <div>
          <p className="label !mb-1.5">Objetivo</p>
          <SingleChipGroup
            options={OBJECTIVE_OPTIONS}
            value={form.objective}
            onChange={(value) => setForm({ ...form, objective: value })}
            customPlaceholder="Objetivo personalizado"
          />
        </div>
        <div className="sm:col-span-2">
          <p className="label !mb-1.5">Elementos</p>
          <MultiChipGroup
            options={EQUIPMENT_OPTIONS}
            selected={form.equipment}
            onChange={(value) => setForm({ ...form, equipment: value })}
            customPlaceholder="Elementos personalizados"
          />
          <p className="mt-1.5 text-[10px] text-cream-muted">Podés elegir varios elementos tocando cada opción.</p>
        </div>
      </section>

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
