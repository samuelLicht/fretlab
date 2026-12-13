/** Repaso espaciado con el sistema Leitner de 5 cajas. */

export const BOX_INTERVALS = [0, 1, 3, 7, 14];
export const MAX_BOX = BOX_INTERVALS.length - 1;

export interface CardState {
  box: number;
  /** Día (YYYY-MM-DD) desde el que vuelve a tocar repasarla. */
  due: string;
  seen: number;
  correct: number;
}

export type Deck = Record<string, CardState>;

const toDate = (day: string) => new Date(`${day}T12:00:00`);

export function shiftDay(day: string, days: number): string {
  const date = toDate(day);
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Acertar sube una caja; fallar la devuelve a la primera. */
export function review(state: CardState | undefined, correct: boolean, today: string): CardState {
  const current = state ?? { box: 0, due: today, seen: 0, correct: 0 };
  const box = correct ? Math.min(current.box + 1, MAX_BOX) : 0;
  return {
    box,
    due: shiftDay(today, BOX_INTERVALS[box]),
    seen: current.seen + 1,
    correct: current.correct + (correct ? 1 : 0),
  };
}

export const isDue = (state: CardState | undefined, today: string) => !state || state.due <= today;

/** Primero las que ya tocaban (las de cajas bajas antes), luego palabras nuevas. */
export function dueQueue(ids: string[], deck: Deck, today: string, newLimit = 8): string[] {
  const review = ids
    .filter((id) => deck[id] && deck[id].due <= today)
    .sort((a, b) => deck[a].box - deck[b].box || deck[a].due.localeCompare(deck[b].due));
  const fresh = ids.filter((id) => !deck[id]).slice(0, newLimit);
  return [...review, ...fresh];
}

export function deckSummary(ids: string[], deck: Deck) {
  const learned = ids.filter((id) => (deck[id]?.box ?? 0) >= 3).length;
  const started = ids.filter((id) => deck[id]).length;
  return { total: ids.length, started, learned };
}
