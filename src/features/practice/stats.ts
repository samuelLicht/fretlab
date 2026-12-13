/** Cálculos de la práctica diaria: minutos por día, racha y calendario. */

export interface SessionLike {
  startedAt: string;
  durationSec: number;
}

/** Minutos mínimos para que un día cuente en la racha. */
export const STREAK_MIN_SEC = 10 * 60;
/** Meta diaria: una hora. */
export const DAILY_GOAL_SEC = 60 * 60;

const pad = (n: number) => String(n).padStart(2, "0");

/** Clave del día en hora local, p. ej. "2026-12-13". */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Segundos practicados por día. */
export function secondsByDay(sessions: SessionLike[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const s of sessions) {
    const date = new Date(s.startedAt);
    if (Number.isNaN(date.getTime())) continue;
    const key = dayKey(date);
    map.set(key, (map.get(key) ?? 0) + Math.max(0, s.durationSec));
  }
  return map;
}

/**
 * Días seguidos con práctica suficiente. Si hoy todavía no llegas al mínimo,
 * la racha sigue viva contando desde ayer.
 */
export function currentStreak(sessions: SessionLike[], today: Date = new Date()): number {
  const days = secondsByDay(sessions);
  const counts = (d: Date) => (days.get(dayKey(d)) ?? 0) >= STREAK_MIN_SEC;
  let cursor = counts(today) ? today : addDays(today, -1);
  let streak = 0;
  while (counts(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Convierte "2026-12-13" en una fecha local. */
function parseDayKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** La racha más larga de toda la historia. */
export function bestStreak(sessions: SessionLike[]): number {
  const keys = [...secondsByDay(sessions)]
    .filter(([, sec]) => sec >= STREAK_MIN_SEC)
    .map(([key]) => key)
    .sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const key of keys) {
    run = prev !== null && dayKey(addDays(parseDayKey(prev), 1)) === key ? run + 1 : 1;
    best = Math.max(best, run);
    prev = key;
  }
  return best;
}

export interface CalendarDay {
  key: string;
  seconds: number;
  isToday: boolean;
  isFuture: boolean;
}

/** Semanas (lunes a domingo) que terminan en la semana actual, de la más vieja a la más nueva. */
export function calendarWeeks(sessions: SessionLike[], weeks: number, today: Date = new Date()): CalendarDay[][] {
  const days = secondsByDay(sessions);
  const weekday = (today.getDay() + 6) % 7; // lunes = 0
  const start = addDays(today, -weekday - (weeks - 1) * 7);
  const todayKey = dayKey(today);
  const result: CalendarDay[][] = [];
  for (let w = 0; w < weeks; w++) {
    const week: CalendarDay[] = [];
    for (let d = 0; d < 7; d++) {
      const date = addDays(start, w * 7 + d);
      const key = dayKey(date);
      week.push({ key, seconds: days.get(key) ?? 0, isToday: key === todayKey, isFuture: date > today && key !== todayKey });
    }
    result.push(week);
  }
  return result;
}

/** "1 h 05 min", "12 min", "45 s". */
export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h} h ${pad(m)} min`;
  if (m > 0) return `${m} min`;
  return `${sec} s`;
}

/** "07:30" para un cronómetro. */
export function formatClock(totalSec: number): string {
  const sec = Math.max(0, Math.ceil(totalSec));
  const m = Math.floor(sec / 60);
  return `${pad(m)}:${pad(sec % 60)}`;
}
