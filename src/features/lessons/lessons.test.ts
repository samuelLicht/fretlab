import * as alphaTab from "@coderline/alphatab";
import { describe, expect, it } from "vitest";
import { LESSONS, lessonTex, nextLesson } from "./lessons";

function parse(tex: string) {
  const importer = new alphaTab.importer.AlphaTexImporter();
  importer.initFromString(tex, new alphaTab.Settings());
  return importer.readScore();
}

describe("lessons", () => {
  it("have unique ids and sane tempos", () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    for (const l of LESSONS) expect(l.startBpm).toBeLessThan(l.targetBpm);
  });

  it.each(LESSONS.map((l) => [l.id, l] as const))("%s parses as alphaTex with full bars", (_, lesson) => {
    const score = parse(lessonTex(lesson, 75));
    expect(score.tempo).toBe(75);
    expect(score.masterBars.length).toBeGreaterThan(0);
    for (const bar of score.tracks[0].staves[0].bars) {
      const filled = bar.voices[0].beats.reduce((sum, beat) => sum + beat.playbackDuration, 0);
      expect(filled).toBe(bar.masterBar.calculateDuration());
    }
  });

  it("finds the next lesson to learn", () => {
    expect(nextLesson(new Set())?.id).toBe(LESSONS[0].id);
    expect(nextLesson(new Set([LESSONS[0].id]))?.id).toBe(LESSONS[1].id);
    expect(nextLesson(new Set(LESSONS.map((l) => l.id)))).toBeNull();
  });
});
