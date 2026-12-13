/** Compara respuestas escritas sin castigar mayúsculas, tildes ni puntuación. */

export function normalizeAnswer(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'\s-]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const CONTRACTIONS: Record<string, string> = {
  "i'm": "i am",
  "don't": "do not",
  "doesn't": "does not",
  "isn't": "is not",
  "aren't": "are not",
  "can't": "can not",
  "cannot": "can not",
  "it's": "it is",
  "that's": "that is",
  "let's": "let us",
  "i'll": "i will",
  "we're": "we are",
  "you're": "you are",
};

const expand = (text: string) =>
  normalizeAnswer(text)
    .split(" ")
    .map((word) => CONTRACTIONS[word] ?? word)
    .join(" ");

export function sameAnswer(given: string, expected: string): boolean {
  return expand(given) === expand(expected);
}

/** Proporción de palabras de la frase original que se escribieron en su lugar (0 a 1). */
export function wordAccuracy(given: string, expected: string): number {
  const a = expand(given).split(" ").filter(Boolean);
  const b = expand(expected).split(" ").filter(Boolean);
  if (!b.length) return 0;
  // Subsecuencia común más larga, para no castigar todo por una palabra faltante.
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[a.length][b.length] / Math.max(b.length, a.length);
}

/** Marca cada palabra de la frase esperada como acertada o no. */
export function diffWords(given: string, expected: string): { word: string; ok: boolean }[] {
  const typed = new Set(expand(given).split(" "));
  return expected.split(/\s+/).map((word) => ({
    word,
    ok: expand(word)
      .split(" ")
      .every((part) => typed.has(part)),
  }));
}
