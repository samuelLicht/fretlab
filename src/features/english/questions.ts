import type { Word } from "./vocabulary";

/** Mezcla estable con Fisher-Yates usando el generador que se le pase. */
export function shuffle<T>(items: T[], rand: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface QuizQuestion {
  word: Word;
  /** true: se muestra en inglés y se elige la traducción. */
  toSpanish: boolean;
  options: string[];
  answer: string;
}

/** Pregunta de opción múltiple con distractores de la misma categoría cuando se puede. */
export function makeQuiz(word: Word, all: Word[], rand: () => number = Math.random): QuizQuestion {
  const toSpanish = rand() < 0.5;
  const label = (w: Word) => (toSpanish ? w.es : w.en);
  const sameCategory = all.filter((w) => w.id !== word.id && w.category === word.category);
  const others = all.filter((w) => w.id !== word.id && w.category !== word.category);
  const distractors: string[] = [];
  for (const w of [...shuffle(sameCategory, rand), ...shuffle(others, rand)]) {
    const text = label(w);
    if (text !== label(word) && !distractors.includes(text)) distractors.push(text);
    if (distractors.length === 3) break;
  }
  return { word, toSpanish, options: shuffle([label(word), ...distractors], rand), answer: label(word) };
}

export interface GapQuestion {
  word: Word;
  before: string;
  after: string;
  answer: string;
}

/** Quita la palabra de su frase de ejemplo para que se escriba. */
export function makeGap(word: Word): GapQuestion | null {
  const index = word.example.toLowerCase().indexOf(word.en.toLowerCase());
  if (index < 0) return null;
  return {
    word,
    before: word.example.slice(0, index),
    after: word.example.slice(index + word.en.length),
    answer: word.example.slice(index, index + word.en.length),
  };
}
