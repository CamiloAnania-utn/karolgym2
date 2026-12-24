import { useEffect, useState } from "react";
import Icon from "../Icon";
import {
  CATEGORY_OPTIONS,
  DURATION_OPTIONS,
  EQUIPMENT_OPTIONS,
  EXERCISE_CATEGORIES,
  LEVEL_OPTIONS,
  OBJECTIVE_OPTIONS,
  RECOMMENDED_EXERCISES,
} from "../../utils/exerciseCatalog";

function normalizeText(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function normalizeOrder(order) {
  if (order === "" || order === null || order === undefined) return undefined;
  return Number(order);
}

function formErrorMessage(err, fallback) {
  return err?.response?.data?.error || fallback;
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

export default function RoutineForm({ initial, nextOrder, onSave, onCancel }) {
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
        exercises: [...current.exercises, { name: exercise.name, sets: exercise.sets }],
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
  const categoryOptions = [...new Set([...CATEGORY_OPTIONS, ...form.categories])];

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
          <p className="mt-0.5 text-xs text-cream-muted">Armá la lista con los ejercicios recomendados o creá uno personalizado.</p>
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
            Todavía no hay ejercicios. Elegí ejercicios recomendados abajo o creá uno personalizado.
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
