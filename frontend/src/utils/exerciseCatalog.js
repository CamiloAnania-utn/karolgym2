// Catalogo recomendado para crear rutinas rapido desde el panel de admin.
// Cubre fuerza, core, cardio y movilidad con los ejercicios mas usados.
export const RECOMMENDED_EXERCISES = [
  { name: "Sentadilla", sets: 4, category: "Fuerza" },
  { name: "Peso muerto", sets: 4, category: "Fuerza" },
  { name: "Press de banca", sets: 4, category: "Fuerza" },
  { name: "Press militar", sets: 3, category: "Fuerza" },
  { name: "Remo con mancuerna", sets: 3, category: "Fuerza" },
  { name: "Dominadas", sets: 3, category: "Fuerza" },
  { name: "Zancadas", sets: 3, category: "Fuerza" },
  { name: "Hip thrust", sets: 4, category: "Fuerza" },
  { name: "Flexiones", sets: 3, category: "Fuerza" },
  { name: "Curl de bíceps", sets: 3, category: "Fuerza" },
  { name: "Extensión de tríceps", sets: 3, category: "Fuerza" },
  { name: "Elevaciones laterales", sets: 3, category: "Fuerza" },
  { name: "Plancha", sets: 3, category: "Core" },
  { name: "Abdominales", sets: 3, category: "Core" },
  { name: "Mountain climbers", sets: 3, category: "Core" },
  { name: "Burpees", sets: 3, category: "Cardio" },
  { name: "Jumping jacks", sets: 3, category: "Cardio" },
  { name: "Trote continuo", sets: 1, category: "Cardio" },
  { name: "Caminata rápida", sets: 1, category: "Cardio" },
  { name: "Movilidad y estiramiento", sets: 1, category: "Movilidad" },
];

export const EXERCISE_CATEGORIES = ["Fuerza", "Core", "Cardio", "Movilidad"];

export const ROUTINE_TEMPLATES = [
  {
    id: "full_body",
    label: "Full Body",
    description: "Cuerpo completo",
    meta: { objective: "Full Body", categories: ["Full Body", "Fuerza"], equipment: "Mancuernas + colchoneta", durationMinutes: 45, level: "Inicial" },
    exercises: [
      { name: "Sentadilla", sets: 4 },
      { name: "Press de banca", sets: 3 },
      { name: "Remo con mancuerna", sets: 3 },
      { name: "Plancha", sets: 3 },
    ],
  },
  {
    id: "tren_inferior",
    label: "Tren inferior",
    description: "Piernas y glúteos",
    meta: { objective: "Glúteos", categories: ["Full Body", "Fuerza"], equipment: "Mancuernas", durationMinutes: 45, level: "Inicial" },
    exercises: [
      { name: "Sentadilla", sets: 4 },
      { name: "Peso muerto", sets: 4 },
      { name: "Zancadas", sets: 3 },
      { name: "Hip thrust", sets: 3 },
    ],
  },
  {
    id: "tren_superior",
    label: "Tren superior",
    description: "Espalda, pecho y brazos",
    meta: { objective: "Fuerza", categories: ["Full Body", "Fuerza"], equipment: "Mancuernas + barra", durationMinutes: 45, level: "Intermedio" },
    exercises: [
      { name: "Press de banca", sets: 4 },
      { name: "Press militar", sets: 3 },
      { name: "Remo con mancuerna", sets: 3 },
      { name: "Dominadas", sets: 3 },
    ],
  },
  {
    id: "core_cardio",
    label: "Core + Cardio",
    description: "Rutina corta y dinámica",
    meta: { objective: "Core", categories: ["Core", "Cardio"], equipment: "Colchoneta", durationMinutes: 30, level: "Inicial" },
    exercises: [
      { name: "Plancha", sets: 3 },
      { name: "Abdominales", sets: 3 },
      { name: "Mountain climbers", sets: 3 },
      { name: "Burpees", sets: 3 },
    ],
  },
  {
    id: "running",
    label: "Running",
    description: "Cardio y movilidad",
    meta: { objective: "Resistencia", categories: ["Running", "Cardio"], equipment: "Zapatillas", durationMinutes: 30, level: "Inicial" },
    exercises: [
      { name: "Jumping jacks", sets: 2 },
      { name: "Trote continuo", sets: 1 },
      { name: "Caminata rápida", sets: 1 },
      { name: "Movilidad y estiramiento", sets: 1 },
    ],
  },
];

export const DURATION_OPTIONS = [20, 30, 45, 60];
export const LEVEL_OPTIONS = ["Inicial", "Intermedio", "Avanzado"];
export const OBJECTIVE_OPTIONS = ["Full Body", "Fuerza", "Glúteos", "Core", "Cardio", "Resistencia", "Movilidad"];
export const EQUIPMENT_OPTIONS = ["Sin elementos", "Mancuernas + colchoneta", "Mancuernas", "Colchoneta", "Banda elástica", "Zapatillas", "Barra", "Pesa rusa"];
export const CATEGORY_OPTIONS = ["Full Body", "Fuerza", "Glúteos", "Core", "Cardio", "Running", "Movilidad"];
