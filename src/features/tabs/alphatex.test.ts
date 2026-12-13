import { describe, expect, it } from "vitest";
import { insertAt, texTitle, withTempo } from "./alphatex";

describe("alphatex helpers", () => {
  it("inserts a snippet at the cursor", () => {
    expect(insertAt("ab", 1, 1, "X")).toEqual({ text: "aXb", cursor: 2 });
    expect(insertAt("abcd", 1, 3, "X")).toEqual({ text: "aXd", cursor: 2 });
  });

  it("reads the title", () => {
    expect(texTitle('\\title "Riff 1"\n:4 0.6')).toBe("Riff 1");
    expect(texTitle(":4 0.6")).toBeNull();
    expect(texTitle('\\title ""')).toBeNull();
  });

  it("replaces or adds the tempo", () => {
    expect(withTempo("\\tempo 90\n:4 0.6", 120)).toBe("\\tempo 120\n:4 0.6");
    expect(withTempo(":4 0.6", 72.4)).toBe("\\tempo 72\n:4 0.6");
  });
});
