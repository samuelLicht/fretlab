import { describe, expect, it } from "vitest";
import { frequencyToNote, midiToFrequency, nearestString } from "./notes";

describe("frequencyToNote", () => {
  it("reads A4 at 440 Hz", () => {
    expect(frequencyToNote(440)).toMatchObject({ name: "A", octave: 4, cents: 0, midi: 69 });
  });

  it("reads the low E string", () => {
    expect(frequencyToNote(82.41)).toMatchObject({ name: "E", octave: 2 });
  });

  it("reports cents when sharp", () => {
    const reading = frequencyToNote(445);
    expect(reading?.name).toBe("A");
    expect(reading?.cents).toBeGreaterThan(15);
  });

  it("returns null for invalid input", () => {
    expect(frequencyToNote(0)).toBeNull();
    expect(frequencyToNote(Number.NaN)).toBeNull();
  });
});

describe("nearestString", () => {
  it("finds the G string", () => {
    expect(nearestString(midiToFrequency(55))?.string.number).toBe(3);
  });

  it("measures how flat the B string is", () => {
    const result = nearestString(midiToFrequency(59) * 0.99);
    expect(result?.string.number).toBe(2);
    expect(result?.cents).toBeLessThan(-10);
  });
});
