export const MIN_BPM = 30;
export const MAX_BPM = 300;

export type Subdivision = 1 | 2 | 3 | 4;

export const clampBpm = (bpm: number) => Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));

/** Segundos entre cada clic, contando subdivisiones (corcheas, tresillos, semicorcheas). */
export const clickInterval = (bpm: number, subdivision: Subdivision) => 60 / clampBpm(bpm) / subdivision;

export type ClickKind = "accent" | "beat" | "sub";

/** Tipo de clic para el índice de clic dentro del compás. */
export function clickKind(clickIndex: number, beatsPerBar: number, subdivision: Subdivision): ClickKind {
  const clicksPerBar = beatsPerBar * subdivision;
  const inBar = ((clickIndex % clicksPerBar) + clicksPerBar) % clicksPerBar;
  if (inBar === 0) return "accent";
  return inBar % subdivision === 0 ? "beat" : "sub";
}

/**
 * Calcula el BPM a partir de los toques del botón TAP (en milisegundos).
 * Usa los últimos toques y descarta pausas largas.
 */
export function tapTempo(taps: number[], maxGapMs = 2000, window = 6): number | null {
  const recent: number[] = [];
  for (let i = taps.length - 1; i >= 0 && recent.length < window; i--) {
    if (recent.length > 0 && recent[0] - taps[i] > maxGapMs) break;
    recent.unshift(taps[i]);
  }
  if (recent.length < 2) return null;
  const gaps = recent.slice(1).map((t, i) => t - recent[i]);
  const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  return clampBpm(60000 / avg);
}
