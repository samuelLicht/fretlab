import { describe, expect, it } from "vitest";
import { clampBpm, clickInterval, clickKind, tapTempo } from "./timing";

describe("clickInterval", () => {
  it("is 0.5 s per beat at 120 BPM", () => {
    expect(clickInterval(120, 1)).toBeCloseTo(0.5);
  });

  it("divides by the subdivision", () => {
    expect(clickInterval(120, 2)).toBeCloseTo(0.25);
    expect(clickInterval(60, 3)).toBeCloseTo(1 / 3);
  });

  it("clamps the tempo", () => {
    expect(clampBpm(10)).toBe(30);
    expect(clampBpm(999)).toBe(300);
  });
});

describe("clickKind", () => {
  it("accents the first click of each bar", () => {
    expect(clickKind(0, 4, 1)).toBe("accent");
    expect(clickKind(4, 4, 1)).toBe("accent");
    expect(clickKind(1, 4, 1)).toBe("beat");
  });

  it("marks subdivisions between beats", () => {
    expect(clickKind(1, 4, 2)).toBe("sub");
    expect(clickKind(2, 4, 2)).toBe("beat");
    expect(clickKind(8, 4, 2)).toBe("accent");
  });
});

describe("tapTempo", () => {
  it("needs at least two taps", () => {
    expect(tapTempo([1000])).toBeNull();
  });

  it("averages the gaps", () => {
    expect(tapTempo([0, 500, 1000, 1500])).toBe(120);
  });

  it("ignores taps before a long pause", () => {
    expect(tapTempo([0, 300, 5000, 5500, 6000])).toBe(120);
  });
});
