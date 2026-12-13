import { describe, expect, it } from "vitest";
import { bandEnergy, logBars, pitchClassHue, rms, smooth } from "./bands";

const SR = 48000;

function spectrumWithPeak(hz: number, size = 1024) {
  const freq = new Uint8Array(size);
  const binHz = SR / 2 / size;
  freq[Math.round(hz / binHz)] = 255;
  return freq;
}

describe("visualizer bands", () => {
  it("puts energy in the right band", () => {
    const freq = spectrumWithPeak(110);
    expect(bandEnergy(freq, SR, 20, 250)).toBeGreaterThan(0);
    expect(bandEnergy(freq, SR, 2000, 8000)).toBe(0);
  });

  it("builds log bars where low notes land in the first bars", () => {
    const bars = logBars(spectrumWithPeak(82), SR, 32);
    expect(bars).toHaveLength(32);
    const loudest = bars.indexOf(Math.max(...bars));
    expect(loudest).toBeLessThan(8);
  });

  it("measures RMS", () => {
    expect(rms(new Float32Array([1, -1, 1, -1]))).toBe(1);
    expect(rms(new Float32Array(0))).toBe(0);
  });

  it("rises fast and falls slowly", () => {
    expect(smooth(0, 1)).toBe(0.5);
    expect(smooth(1, 0)).toBeCloseTo(0.88);
  });

  it("gives each note a hue on the circle of fifths", () => {
    expect(pitchClassHue(0)).toBe(0); // Do
    expect(pitchClassHue(7)).toBe(30); // Sol, vecino de Do
    expect(new Set(Array.from({ length: 12 }, (_, i) => pitchClassHue(i))).size).toBe(12);
  });
});
