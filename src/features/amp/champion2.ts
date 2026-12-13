/**
 * Modelo del Fender Champion II 25 según su manual:
 * perillas Gain, Volume, Voice (12), Treble, Bass, FX Level y FX Select (13 con Off),
 * más el botón TAP para el tempo de delays y trémolos.
 */

export const AMP_MODEL = "Fender Champion II 25";
export const PRESET_FILE_KIND = "fretlab.amp-preset";
export const PRESET_FILE_VERSION = 1;

export const VOICES = [
  "Fender Classic Tweed Deluxe",
  "Fender Classic Bassman",
  "Fender Classic '65 Deluxe",
  "Fender Classic '65 Twin",
  "Fender Modern Bassbreaker 15",
  "Fender Modern Super-Sonic 22",
  "British '70s",
  "British '60s",
  "High Gain Modded British",
  "High Gain Modern Metal",
  "High Gain American '90s",
  "High Gain Ultra Gain",
] as const;

export const EFFECTS = [
  "Off",
  "Chorus",
  "Phaser",
  "Vibratone",
  "Vintage Tremolo",
  "Harmonic Tremolo",
  "Mono Delay",
  "Tape Delay",
  "Spring Reverb",
  "Small Room Reverb",
  "Mod Large Hall Reverb",
  "Tape Delay/Reverb",
  "Mod Delay+Hall Reverb",
] as const;

/** Efectos cuyo tiempo o velocidad se puede marcar con TAP. */
export const TAP_EFFECTS = new Set<number>([5, 6, 7, 8, 12, 13]);

export interface AmpSettings {
  gain: number;
  volume: number;
  treble: number;
  bass: number;
  fxLevel: number;
  /** Posición 1-12 de la perilla VOICE. */
  voice: number;
  /** Posición 1-13 de la perilla FX SELECT (1 = Off). */
  fxSelect: number;
  /** Tempo marcado con TAP, si aplica. */
  tapBpm: number | null;
}

export const KNOB_MIN = 0;
export const KNOB_MAX = 10;

export const DEFAULT_SETTINGS: AmpSettings = {
  gain: 3,
  volume: 4,
  treble: 5,
  bass: 5,
  fxLevel: 0,
  voice: 3,
  fxSelect: 1,
  tapBpm: null,
};

export const KNOBS = [
  { key: "gain", label: "Gain" },
  { key: "volume", label: "Volume" },
  { key: "treble", label: "Treble" },
  { key: "bass", label: "Bass" },
  { key: "fxLevel", label: "FX Level" },
] as const satisfies ReadonlyArray<{ key: keyof AmpSettings; label: string }>;

export const voiceName = (position: number) => VOICES[position - 1] ?? "Desconocida";
export const effectName = (position: number) => EFFECTS[position - 1] ?? "Desconocido";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const roundHalf = (value: number) => Math.round(value * 2) / 2;

/** Corrige valores fuera de rango para que siempre representen una posición real del ampli. */
export function normalizeSettings(input: Partial<AmpSettings>): AmpSettings {
  const s = { ...DEFAULT_SETTINGS, ...input };
  const knob = (v: unknown, fallback: number) =>
    typeof v === "number" && Number.isFinite(v) ? roundHalf(clamp(v, KNOB_MIN, KNOB_MAX)) : fallback;
  const position = (v: unknown, max: number, fallback: number) =>
    typeof v === "number" && Number.isFinite(v) ? clamp(Math.round(v), 1, max) : fallback;

  return {
    gain: knob(s.gain, DEFAULT_SETTINGS.gain),
    volume: knob(s.volume, DEFAULT_SETTINGS.volume),
    treble: knob(s.treble, DEFAULT_SETTINGS.treble),
    bass: knob(s.bass, DEFAULT_SETTINGS.bass),
    fxLevel: knob(s.fxLevel, DEFAULT_SETTINGS.fxLevel),
    voice: position(s.voice, VOICES.length, DEFAULT_SETTINGS.voice),
    fxSelect: position(s.fxSelect, EFFECTS.length, DEFAULT_SETTINGS.fxSelect),
    tapBpm:
      typeof s.tapBpm === "number" && Number.isFinite(s.tapBpm)
        ? clamp(Math.round(s.tapBpm), 30, 300)
        : null,
  };
}

export interface PresetFile {
  kind: typeof PRESET_FILE_KIND;
  version: number;
  ampModel: string;
  name: string;
  song: { title: string; artist: string } | null;
  settings: AmpSettings;
  notes: string;
  exportedAt: string;
}

export function buildPresetFile(params: {
  name: string;
  settings: AmpSettings;
  notes?: string;
  song?: { title: string; artist: string } | null;
  now?: Date;
}): PresetFile {
  return {
    kind: PRESET_FILE_KIND,
    version: PRESET_FILE_VERSION,
    ampModel: AMP_MODEL,
    name: params.name.trim() || "Preset sin nombre",
    song: params.song ?? null,
    settings: normalizeSettings(params.settings),
    notes: params.notes ?? "",
    exportedAt: (params.now ?? new Date()).toISOString(),
  };
}

export class PresetFileError extends Error {}

/** Lee un archivo de preset compartido y lo valida antes de guardarlo. */
export function parsePresetFile(text: string): PresetFile {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new PresetFileError("El archivo no es un JSON válido.");
  }
  if (typeof data !== "object" || data === null) {
    throw new PresetFileError("El archivo no tiene el formato de un preset.");
  }
  const d = data as Record<string, unknown>;
  if (d.kind !== PRESET_FILE_KIND) {
    throw new PresetFileError("Este archivo no es un preset de Fretlab.");
  }
  if (typeof d.version !== "number" || d.version > PRESET_FILE_VERSION) {
    throw new PresetFileError("El preset es de una versión más nueva de Fretlab.");
  }
  if (d.ampModel !== AMP_MODEL) {
    throw new PresetFileError(`El preset es para otro amplificador (${String(d.ampModel)}).`);
  }
  const song =
    typeof d.song === "object" && d.song !== null
      ? {
          title: String((d.song as Record<string, unknown>).title ?? ""),
          artist: String((d.song as Record<string, unknown>).artist ?? ""),
        }
      : null;

  return {
    kind: PRESET_FILE_KIND,
    version: d.version,
    ampModel: AMP_MODEL,
    name: typeof d.name === "string" && d.name.trim() ? d.name.trim() : "Preset importado",
    song,
    settings: normalizeSettings((d.settings ?? {}) as Partial<AmpSettings>),
    notes: typeof d.notes === "string" ? d.notes : "",
    exportedAt: typeof d.exportedAt === "string" ? d.exportedAt : "",
  };
}

/** Nombre de archivo seguro para exportar, p. ej. "enter-sandman-solo.fretpreset.json". */
export function presetFileName(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "preset"}.fretpreset.json`;
}
