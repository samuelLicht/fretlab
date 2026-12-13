import { describe, expect, it } from "vitest";
import { bestStreak, calendarWeeks, currentStreak, dayKey, formatClock, formatDuration, secondsByDay } from "./stats";

const at = (y: number, m: number, d: number, h = 18) => new Date(y, m - 1, d, h).toISOString();
const s = (y: number, m: number, d: number, min: number) => ({ startedAt: at(y, m, d), durationSec: min * 60 });

describe("practice stats", () => {
  const today = new Date(2026, 11, 13, 20);

  it("adds up seconds per local day", () => {
    const map = secondsByDay([s(2026, 12, 13, 20), s(2026, 12, 13, 15), s(2026, 12, 12, 5)]);
    expect(map.get("2026-12-13")).toBe(35 * 60);
    expect(map.get("2026-12-12")).toBe(5 * 60);
  });

  it("counts the streak including today", () => {
    expect(currentStreak([s(2026, 12, 13, 30), s(2026, 12, 12, 60), s(2026, 12, 11, 15)], today)).toBe(3);
  });

  it("keeps the streak alive when today has no practice yet", () => {
    expect(currentStreak([s(2026, 12, 12, 60), s(2026, 12, 11, 15)], today)).toBe(2);
  });

  it("breaks on a gap or a day under the minimum", () => {
    expect(currentStreak([s(2026, 12, 13, 30), s(2026, 12, 11, 30)], today)).toBe(1);
    expect(currentStreak([s(2026, 12, 13, 30), s(2026, 12, 12, 5), s(2026, 12, 11, 30)], today)).toBe(1);
    expect(currentStreak([s(2026, 12, 10, 30)], today)).toBe(0);
  });

  it("finds the best streak across month boundaries", () => {
    const sessions = [s(2026, 11, 29, 20), s(2026, 11, 30, 20), s(2026, 12, 1, 20), s(2026, 12, 5, 20), s(2026, 12, 6, 20)];
    expect(bestStreak(sessions)).toBe(3);
    expect(bestStreak([])).toBe(0);
  });

  it("builds Monday-first calendar weeks ending this week", () => {
    const weeks = calendarWeeks([s(2026, 12, 13, 40)], 2, today);
    expect(weeks).toHaveLength(2);
    expect(weeks[0][0].key).toBe("2026-11-30"); // lunes
    const last = weeks[1][6];
    expect(last.key).toBe(dayKey(today)); // el 13 es domingo
    expect(last.isToday).toBe(true);
    expect(last.seconds).toBe(40 * 60);
  });

  it("formats durations", () => {
    expect(formatDuration(3900)).toBe("1 h 05 min");
    expect(formatDuration(720)).toBe("12 min");
    expect(formatClock(450)).toBe("07:30");
    expect(formatClock(0.2)).toBe("00:01");
  });
});
