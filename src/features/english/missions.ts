/** Misiones diarias, nivel y experiencia. */

export type MissionKind = "flashcards" | "quiz" | "dictation" | "gap" | "dialogue" | "guitar";

export interface MissionTemplate {
  id: string;
  kind: MissionKind;
  title: string;
  detail: string;
  goal: number;
  xp: number;
}

export const MISSION_POOL: MissionTemplate[] = [
  { id: "cards-10", kind: "flashcards", title: "Repasa 10 tarjetas", detail: "Vocabulario con repaso espaciado.", goal: 10, xp: 30 },
  { id: "cards-20", kind: "flashcards", title: "Repasa 20 tarjetas", detail: "Una ronda larga de vocabulario.", goal: 20, xp: 50 },
  { id: "quiz-8", kind: "quiz", title: "Acierta 8 en el quiz", detail: "Elige la traducción correcta.", goal: 8, xp: 30 },
  { id: "dictation-3", kind: "dictation", title: "3 dictados", detail: "Escucha y escribe la frase completa.", goal: 3, xp: 40 },
  { id: "gap-5", kind: "gap", title: "Completa 5 frases", detail: "Escribe la palabra que falta.", goal: 5, xp: 30 },
  { id: "dialogue-1", kind: "dialogue", title: "Termina una conversación", detail: "Practica una situación real.", goal: 1, xp: 40 },
  { id: "dialogue-2", kind: "dialogue", title: "Termina dos conversaciones", detail: "Dos situaciones distintas o la misma mejor.", goal: 2, xp: 60 },
  { id: "guitar-say", kind: "guitar", title: "Narra tu práctica en inglés", detail: "Di en voz alta qué tocas mientras practicas: \"Now I'm playing the pentatonic scale at 90 BPM\".", goal: 1, xp: 25 },
];

/** Generador pseudoaleatorio estable a partir del día: mismas misiones todo el día. */
function seeded(day: string) {
  let h = 2166136261;
  for (const ch of day) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** Tres misiones de tipos distintos para el día. */
export function missionsForDay(day: string, count = 3): MissionTemplate[] {
  const rand = seeded(day);
  const pool = [...MISSION_POOL];
  const picked: MissionTemplate[] = [];
  while (picked.length < count && pool.length) {
    const index = Math.floor(rand() * pool.length);
    const [mission] = pool.splice(index, 1);
    if (!picked.some((p) => p.kind === mission.kind)) picked.push(mission);
  }
  return picked;
}

export interface EnglishProgress {
  xp: number;
  /** Avance de misiones por día: { "2026-12-13": { "quiz-8": 5 } } */
  daily: Record<string, Record<string, number>>;
  claimed: Record<string, string[]>;
  dialoguesDone: Record<string, number>;
}

export const EMPTY_PROGRESS: EnglishProgress = { xp: 0, daily: {}, claimed: {}, dialoguesDone: {} };

/** Cada nivel pide 100 XP más que el anterior: 100, 200, 300… */
export function levelFor(xp: number) {
  let level = 1;
  let need = 100;
  let rest = xp;
  while (rest >= need) {
    rest -= need;
    level += 1;
    need += 100;
  }
  return { level, into: rest, need };
}

export function addMissionProgress(progress: EnglishProgress, day: string, kind: MissionKind, amount = 1): EnglishProgress {
  const missions = missionsForDay(day).filter((m) => m.kind === kind);
  if (!missions.length) return progress;
  const today = { ...(progress.daily[day] ?? {}) };
  for (const m of missions) today[m.id] = Math.min(m.goal, (today[m.id] ?? 0) + amount);
  // Solo se guarda el avance de los últimos días para que no crezca sin fin.
  const daily = Object.fromEntries(
    Object.entries({ ...progress.daily, [day]: today })
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 14),
  );
  return { ...progress, daily };
}

export function claimMission(progress: EnglishProgress, day: string, mission: MissionTemplate): EnglishProgress {
  const done = (progress.daily[day]?.[mission.id] ?? 0) >= mission.goal;
  const claimed = progress.claimed[day] ?? [];
  if (!done || claimed.includes(mission.id)) return progress;
  return {
    ...progress,
    xp: progress.xp + mission.xp,
    claimed: Object.fromEntries(
      Object.entries({ ...progress.claimed, [day]: [...claimed, mission.id] })
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, 14),
    ),
  };
}
