/** La rutina diaria: bloques con nombre, minutos y una pantalla de apoyo. */

export interface RoutineBlock {
  id: string;
  name: string;
  minutes: number;
  /** Ruta de la app que ayuda en este bloque. */
  link: string;
}

export const ROUTINE_KEY = "fretlab:routine";

export const LINK_OPTIONS: { value: string; label: string }[] = [
  { value: "/metronomo", label: "Metrónomo" },
  { value: "/lecciones", label: "Lecciones" },
  { value: "/tabs", label: "Tablaturas" },
  { value: "/afinador", label: "Afinador" },
  { value: "/ampli", label: "Ampli" },
  { value: "/", label: "Biblioteca" },
];

/** Ruta sin parámetros, p. ej. "/lecciones?id=x" → "/lecciones". */
export const linkBase = (link: string) => link.split("?")[0] || "/";

export const linkLabel = (link: string) => LINK_OPTIONS.find((o) => o.value === linkBase(link))?.label ?? null;

export const DEFAULT_ROUTINE: RoutineBlock[] = [
  { id: "warmup", name: "Calentamiento", minutes: 10, link: "/lecciones?id=cromatico" },
  { id: "technique", name: "Técnica con metrónomo", minutes: 15, link: "/metronomo" },
  { id: "lesson", name: "Lección del día", minutes: 10, link: "/lecciones" },
  { id: "songs", name: "Canciones", minutes: 20, link: "/tabs" },
  { id: "improv", name: "Improvisación", minutes: 5, link: "/lecciones?id=pentatonica-la" },
];

export const routineMinutes = (blocks: RoutineBlock[]) => blocks.reduce((sum, b) => sum + b.minutes, 0);

/** Limpia una rutina guardada; si no sirve, devuelve la rutina por defecto. */
export function normalizeRoutine(input: unknown): RoutineBlock[] {
  if (!Array.isArray(input)) return DEFAULT_ROUTINE;
  const blocks = input
    .filter((b): b is Record<string, unknown> => typeof b === "object" && b !== null)
    .map((b, i) => ({
      id: typeof b.id === "string" && b.id ? b.id : `block-${i}`,
      name: typeof b.name === "string" && b.name.trim() ? b.name.trim().slice(0, 40) : `Bloque ${i + 1}`,
      minutes:
        typeof b.minutes === "number" && Number.isFinite(b.minutes)
          ? Math.min(120, Math.max(1, Math.round(b.minutes)))
          : 10,
      link: typeof b.link === "string" && b.link.startsWith("/") ? b.link : "/metronomo",
    }));
  return blocks.length > 0 ? blocks : DEFAULT_ROUTINE;
}

export function loadRoutine(): RoutineBlock[] {
  try {
    return normalizeRoutine(JSON.parse(localStorage.getItem(ROUTINE_KEY) ?? "null"));
  } catch {
    return DEFAULT_ROUTINE;
  }
}

export function saveRoutine(blocks: RoutineBlock[]) {
  localStorage.setItem(ROUTINE_KEY, JSON.stringify(normalizeRoutine(blocks)));
}
