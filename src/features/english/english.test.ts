import { describe, expect, it } from "vitest";
import { diffWords, normalizeAnswer, sameAnswer, wordAccuracy } from "./answers";
import { DIALOGUES, maxScore } from "./dialogues";
import { makeGap, makeQuiz } from "./questions";
import { addMissionProgress, claimMission, EMPTY_PROGRESS, levelFor, missionsForDay } from "./missions";
import { BOX_INTERVALS, dueQueue, review, shiftDay } from "./srs";
import { VOCABULARY } from "./vocabulary";

describe("vocabulario", () => {
  it("tiene ids únicos", () => {
    const ids = VOCABULARY.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("cada ejemplo contiene su palabra, para el ejercicio de completar", () => {
    for (const word of VOCABULARY) expect(makeGap(word), word.en).not.toBeNull();
  });
});

describe("repaso Leitner", () => {
  it("sube de caja al acertar y vuelve a la primera al fallar", () => {
    const day = "2026-12-13";
    let state = review(undefined, true, day);
    expect(state.box).toBe(1);
    expect(state.due).toBe(shiftDay(day, BOX_INTERVALS[1]));
    state = review(state, true, day);
    state = review(state, true, day);
    state = review(state, true, day);
    state = review(state, true, day);
    expect(state.box).toBe(4);
    state = review(state, false, day);
    expect(state.box).toBe(0);
    expect(state.due).toBe(day);
    expect(state.seen).toBe(6);
    expect(state.correct).toBe(5);
  });

  it("cruza meses y años al sumar días", () => {
    expect(shiftDay("2026-12-30", 3)).toBe("2027-01-02");
  });

  it("pone primero los repasos vencidos y limita las nuevas", () => {
    const deck = {
      a: { box: 2, due: "2026-12-10", seen: 3, correct: 2 },
      b: { box: 0, due: "2026-12-13", seen: 1, correct: 0 },
      c: { box: 3, due: "2026-12-20", seen: 4, correct: 4 },
    };
    expect(dueQueue(["a", "b", "c", "d", "e", "f"], deck, "2026-12-13", 2)).toEqual(["b", "a", "d", "e"]);
  });
});

describe("respuestas", () => {
  it("ignora mayúsculas, tildes, puntuación y contracciones", () => {
    expect(normalizeAnswer("  Hello,   WORLD! ")).toBe("hello world");
    expect(sameAnswer("I'm in tune", "i am in tune.")).toBe(true);
    expect(sameAnswer("hammer on", "hammer-on")).toBe(true);
    expect(sameAnswer("bend", "slide")).toBe(false);
  });

  it("califica dictados por palabras", () => {
    expect(wordAccuracy("Repeat the last two bars.", "Repeat the last two bars.")).toBe(1);
    expect(wordAccuracy("repeat the last bars", "Repeat the last two bars.")).toBeCloseTo(0.8);
    expect(wordAccuracy("", "Repeat the last two bars.")).toBe(0);
    expect(diffWords("repeat the bars", "Repeat the last bars.").map((d) => d.ok)).toEqual([true, true, false, true]);
  });
});

describe("quiz", () => {
  it("tiene cuatro opciones distintas con la respuesta incluida", () => {
    for (const word of VOCABULARY.slice(0, 20)) {
      const q = makeQuiz(word, VOCABULARY);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.options).toContain(q.answer);
    }
  });
});

describe("conversaciones", () => {
  it("cada opción lleva a un nodo que existe y todas terminan", () => {
    for (const dialogue of DIALOGUES) {
      const ids = new Set(dialogue.nodes.map((n) => n.id));
      expect(ids.has(dialogue.start)).toBe(true);
      expect(ids.size).toBe(dialogue.nodes.length);
      for (const node of dialogue.nodes) {
        expect(node.options.length).toBeGreaterThan(0);
        for (const option of node.options) if (option.next) expect(ids.has(option.next), `${dialogue.id}:${option.next}`).toBe(true);
      }
      expect(dialogue.nodes.some((n) => n.options.some((o) => o.next === null))).toBe(true);
      expect(maxScore(dialogue)).toBeGreaterThan(2);
    }
  });
});

describe("misiones", () => {
  it("da las mismas tres misiones de tipos distintos durante el día", () => {
    const a = missionsForDay("2026-12-13");
    expect(a).toEqual(missionsForDay("2026-12-13"));
    expect(a).toHaveLength(3);
    expect(new Set(a.map((m) => m.kind)).size).toBe(3);
  });

  it("cambia de un día a otro en algún momento de la semana", () => {
    const sets = new Set(Array.from({ length: 7 }, (_, i) => missionsForDay(shiftDay("2026-12-13", i)).map((m) => m.id).join()));
    expect(sets.size).toBeGreaterThan(1);
  });

  it("solo se cobra una vez y al completar la meta", () => {
    const day = "2026-12-13";
    const mission = missionsForDay(day)[0];
    let progress = claimMission(EMPTY_PROGRESS, day, mission);
    expect(progress.xp).toBe(0);
    progress = addMissionProgress(progress, day, mission.kind, mission.goal + 5);
    expect(progress.daily[day][mission.id]).toBe(mission.goal);
    progress = claimMission(progress, day, mission);
    expect(progress.xp).toBe(mission.xp);
    expect(claimMission(progress, day, mission).xp).toBe(mission.xp);
  });

  it("calcula el nivel con metas crecientes", () => {
    expect(levelFor(0)).toEqual({ level: 1, into: 0, need: 100 });
    expect(levelFor(150)).toEqual({ level: 2, into: 50, need: 200 });
    expect(levelFor(300)).toEqual({ level: 3, into: 0, need: 300 });
  });
});
