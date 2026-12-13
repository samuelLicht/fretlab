import { describe, expect, it } from "vitest";
import { formatFromExtension, formatTime, stripExtension } from "./formats";

describe("tab formats", () => {
  it("detects Guitar Pro and MusicXML", () => {
    expect(formatFromExtension("gp5")).toBe("gp");
    expect(formatFromExtension("GPX")).toBe("gp");
    expect(formatFromExtension("mxl")).toBe("musicxml");
    expect(formatFromExtension("pdf")).toBeNull();
  });

  it("strips the extension", () => {
    expect(stripExtension("Enter Sandman.gp5")).toBe("Enter Sandman");
  });

  it("formats playback time", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(65_400)).toBe("1:05");
  });
});
