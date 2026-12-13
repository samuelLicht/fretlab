/** Convierte el espectro del analizador en valores fáciles de animar (0 a 1). */

export interface AudioFrame {
  bass: number;
  mid: number;
  treble: number;
  /** Volumen general. */
  level: number;
  /** Espectro reducido a N barras en escala logarítmica. */
  bars: Float32Array;
  /** Clase de nota detectada (0 = Do … 11 = Si) o null si no hay tono claro. */
  pitchClass: number | null;
}

export const SILENT_FRAME: AudioFrame = {
  bass: 0,
  mid: 0,
  treble: 0,
  level: 0,
  bars: new Float32Array(0),
  pitchClass: null,
};

/** Promedio (0 a 1) de las celdas FFT entre dos frecuencias. */
export function bandEnergy(freq: Uint8Array, sampleRate: number, fromHz: number, toHz: number): number {
  const binHz = sampleRate / 2 / freq.length;
  const start = Math.max(0, Math.floor(fromHz / binHz));
  const end = Math.min(freq.length - 1, Math.ceil(toHz / binHz));
  if (end < start) return 0;
  let sum = 0;
  for (let i = start; i <= end; i++) sum += freq[i];
  return sum / ((end - start + 1) * 255);
}

/** Agrupa el espectro en barras logarítmicas entre 40 Hz y 12 kHz. */
export function logBars(freq: Uint8Array, sampleRate: number, count: number, minHz = 40, maxHz = 12000): Float32Array {
  const bars = new Float32Array(count);
  const ratio = maxHz / minHz;
  for (let i = 0; i < count; i++) {
    const from = minHz * ratio ** (i / count);
    const to = minHz * ratio ** ((i + 1) / count);
    bars[i] = bandEnergy(freq, sampleRate, from, to);
  }
  return bars;
}

/** Volumen RMS (0 a 1) de la forma de onda. */
export function rms(wave: Float32Array): number {
  if (wave.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < wave.length; i++) sum += wave[i] * wave[i];
  return Math.sqrt(sum / wave.length);
}

/** Aplica ganancia y suavizado para que la animación no tiemble. */
export function smooth(previous: number, next: number, attack = 0.5, release = 0.12): number {
  const k = next > previous ? attack : release;
  return previous + (next - previous) * k;
}

/** Colores por nota (rueda cromática), en HSL. */
export function pitchClassHue(pitchClass: number): number {
  return ((pitchClass * 7) % 12) * 30; // círculo de quintas: notas vecinas, colores vecinos
}
