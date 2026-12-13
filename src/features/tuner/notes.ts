export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;

export interface NoteReading {
  name: (typeof NOTE_NAMES)[number];
  octave: number;
  midi: number;
  /** Desviación en cents respecto a la nota más cercana (-50 a +50). */
  cents: number;
  frequency: number;
}

export const midiToFrequency = (midi: number, a4 = 440) => a4 * 2 ** ((midi - 69) / 12);

export function frequencyToNote(frequency: number, a4 = 440): NoteReading | null {
  if (!Number.isFinite(frequency) || frequency <= 0) return null;
  const exact = 69 + 12 * Math.log2(frequency / a4);
  const midi = Math.round(exact);
  const cents = Math.round((exact - midi) * 100);
  return {
    name: NOTE_NAMES[((midi % 12) + 12) % 12],
    octave: Math.floor(midi / 12) - 1,
    midi,
    cents,
    frequency,
  };
}

export interface GuitarString {
  number: number;
  label: string;
  midi: number;
}

/** Afinación estándar, de la 6.ª (grave) a la 1.ª (aguda). */
export const STANDARD_TUNING: GuitarString[] = [
  { number: 6, label: "E2", midi: 40 },
  { number: 5, label: "A2", midi: 45 },
  { number: 4, label: "D3", midi: 50 },
  { number: 3, label: "G3", midi: 55 },
  { number: 2, label: "B3", midi: 59 },
  { number: 1, label: "E4", midi: 64 },
];

/** Cuerda más cercana a la frecuencia y su desviación en cents. */
export function nearestString(frequency: number, tuning = STANDARD_TUNING, a4 = 440) {
  if (!Number.isFinite(frequency) || frequency <= 0) return null;
  const exact = 69 + 12 * Math.log2(frequency / a4);
  let best = tuning[0];
  for (const s of tuning) {
    if (Math.abs(s.midi - exact) < Math.abs(best.midi - exact)) best = s;
  }
  return { string: best, cents: Math.round((exact - best.midi) * 100) };
}

/** Rango útil de una guitarra eléctrica (de un D1 drop hasta trastes altos). */
export const GUITAR_MIN_HZ = 60;
export const GUITAR_MAX_HZ = 1400;
