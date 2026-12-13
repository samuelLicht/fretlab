import { describe, expect, it } from "vitest";
import { DEFAULT_ROUTINE, normalizeRoutine, routineMinutes } from "./routine";

describe("routine", () => {
  it("defaults to one hour", () => {
    expect(routineMinutes(DEFAULT_ROUTINE)).toBe(60);
  });

  it("falls back to the default when the data is unusable", () => {
    expect(normalizeRoutine(null)).toBe(DEFAULT_ROUTINE);
    expect(normalizeRoutine([])).toBe(DEFAULT_ROUTINE);
  });

  it("cleans names, minutes and links", () => {
    const [block] = normalizeRoutine([{ name: "  Solos ", minutes: 500.4, link: "https://x.test" }]);
    expect(block).toEqual({ id: "block-0", name: "Solos", minutes: 120, link: "/metronomo" });
  });
});
