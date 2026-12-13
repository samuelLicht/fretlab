import { describe, expect, it } from "vitest";

// Windows no distingue mayúsculas: "./Exercises" puede abrir exercises.ts en lugar de Exercises.tsx.
describe("nombres de archivo", () => {
  it("no hay dos módulos que solo cambien en mayúsculas o extensión", () => {
    const files = Object.keys(import.meta.glob("/src/**/*.{ts,tsx,js,jsx}"));
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const file of files) {
      const key = file.replace(/\.(tsx?|jsx?)$/, "").toLowerCase();
      const other = seen.get(key);
      if (other) clashes.push(`${other} / ${file}`);
      else seen.set(key, file);
    }
    expect(clashes).toEqual([]);
  });
});
