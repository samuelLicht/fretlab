import { describe, expect, it } from "vitest";
import {
  buildPresetFile,
  DEFAULT_SETTINGS,
  effectName,
  normalizeSettings,
  parsePresetFile,
  PresetFileError,
  presetFileName,
  voiceName,
} from "./champion2";

describe("normalizeSettings", () => {
  it("keeps valid values", () => {
    expect(normalizeSettings(DEFAULT_SETTINGS)).toEqual(DEFAULT_SETTINGS);
  });

  it("clamps knobs to 0-10 and rounds to half steps", () => {
    const s = normalizeSettings({ gain: 12, volume: -3, treble: 6.3 });
    expect(s.gain).toBe(10);
    expect(s.volume).toBe(0);
    expect(s.treble).toBe(6.5);
  });

  it("clamps voice and fx positions to the amp's real positions", () => {
    const s = normalizeSettings({ voice: 20, fxSelect: 0 });
    expect(s.voice).toBe(12);
    expect(s.fxSelect).toBe(1);
  });

  it("falls back to defaults for invalid types", () => {
    const s = normalizeSettings({ gain: Number.NaN, tapBpm: Number.POSITIVE_INFINITY });
    expect(s.gain).toBe(DEFAULT_SETTINGS.gain);
    expect(s.tapBpm).toBeNull();
  });
});

describe("preset files", () => {
  const now = new Date("2026-12-13T12:00:00Z");

  it("round-trips through JSON", () => {
    const file = buildPresetFile({
      name: "Solo crunch",
      settings: { ...DEFAULT_SETTINGS, voice: 7, gain: 6 },
      song: { title: "Song", artist: "Band" },
      now,
    });
    const parsed = parsePresetFile(JSON.stringify(file));
    expect(parsed).toEqual(file);
  });

  it("rejects files from other apps", () => {
    expect(() => parsePresetFile('{"kind":"other"}')).toThrow(PresetFileError);
  });

  it("rejects invalid JSON", () => {
    expect(() => parsePresetFile("not json")).toThrow(PresetFileError);
  });

  it("rejects presets for another amp", () => {
    const file = { ...buildPresetFile({ name: "x", settings: DEFAULT_SETTINGS, now }), ampModel: "Other" };
    expect(() => parsePresetFile(JSON.stringify(file))).toThrow(/otro amplificador/);
  });

  it("sanitizes out-of-range settings on import", () => {
    const file = buildPresetFile({ name: "x", settings: DEFAULT_SETTINGS, now });
    const tampered = { ...file, settings: { ...file.settings, gain: 99 } };
    expect(parsePresetFile(JSON.stringify(tampered)).settings.gain).toBe(10);
  });
});

describe("names", () => {
  it("maps positions to manual names", () => {
    expect(voiceName(1)).toBe("Fender Classic Tweed Deluxe");
    expect(effectName(1)).toBe("Off");
    expect(effectName(13)).toBe("Mod Delay+Hall Reverb");
  });

  it("builds a safe file name", () => {
    expect(presetFileName("Canción Ñandú: solo!")).toBe("cancion-nandu-solo.fretpreset.json");
    expect(presetFileName("   ")).toBe("preset.fretpreset.json");
  });
});
