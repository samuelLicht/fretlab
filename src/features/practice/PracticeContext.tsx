import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { sessionsRepo } from "../../lib/repository";
import type { PracticeBlockLog } from "../../lib/types";
import type { RoutineBlock } from "./routine";

type Status = "idle" | "running" | "paused" | "finished";

interface RunState {
  status: Status;
  blocks: RoutineBlock[];
  index: number;
  /** Segundos hechos en cada bloque. */
  done: number[];
  startedAt: string | null;
}

interface PracticeApi extends RunState {
  totalDone: number;
  totalPlanned: number;
  current: RoutineBlock | null;
  remainingInBlock: number;
  /** Cambia cada vez que se guarda una sesión, para recargar estadísticas. */
  savedCount: number;
  start(blocks: RoutineBlock[]): void;
  pause(): void;
  resume(): void;
  skip(): void;
  finish(notes: string): Promise<void>;
  discard(): void;
}

const RUN_KEY = "fretlab:practice-run";
const IDLE: RunState = { status: "idle", blocks: [], index: 0, done: [], startedAt: null };

const PracticeContext = createContext<PracticeApi | null>(null);

function restore(): RunState {
  try {
    const saved = JSON.parse(localStorage.getItem(RUN_KEY) ?? "null") as RunState | null;
    if (!saved || !Array.isArray(saved.blocks) || saved.blocks.length === 0) return IDLE;
    // Si la app se cerró a mitad de sesión, vuelve en pausa.
    return { ...saved, status: saved.status === "running" ? "paused" : saved.status };
  } catch {
    return IDLE;
  }
}

/** Dos notas cortas para avisar el cambio de bloque. */
function chime(final: boolean) {
  try {
    const ctx = new AudioContext();
    const notes = final ? [659.25, 783.99, 1046.5] : [783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.18;
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
    window.setTimeout(() => void ctx.close(), 1500);
  } catch {
    // Sin audio disponible: el cambio se ve en pantalla igualmente.
  }
}

export function PracticeProvider({ children }: { children: ReactNode }) {
  const [run, setRun] = useState<RunState>(restore);
  const [savedCount, setSavedCount] = useState(0);
  const lastTick = useRef<number | null>(null);

  useEffect(() => {
    if (run.status === "idle") localStorage.removeItem(RUN_KEY);
    else localStorage.setItem(RUN_KEY, JSON.stringify(run));
  }, [run]);

  // Suena al completar un bloque por tiempo (no al saltarlo).
  const prev = useRef({ index: run.index, status: run.status });
  useEffect(() => {
    const before = prev.current;
    prev.current = { index: run.index, status: run.status };
    if (before.status !== "running") return;
    const completed = (i: number) => (run.done[i] ?? 0) >= (run.blocks[i]?.minutes ?? Infinity) * 60;
    if (run.status === "finished" && completed(before.index)) chime(true);
    else if (run.index > before.index && completed(before.index)) chime(false);
  }, [run.index, run.status]);

  useEffect(() => {
    if (run.status !== "running") {
      lastTick.current = null;
      return;
    }
    lastTick.current = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const delta = (now - (lastTick.current ?? now)) / 1000;
      lastTick.current = now;
      setRun((r) => {
        if (r.status !== "running") return r;
        const done = [...r.done];
        done[r.index] = (done[r.index] ?? 0) + delta;
        const limit = r.blocks[r.index].minutes * 60;
        if (done[r.index] < limit) return { ...r, done };
        done[r.index] = limit;
        const index = r.index + 1;
        const finished = index >= r.blocks.length;
        return finished ? { ...r, done, status: "finished" } : { ...r, done, index };
      });
    }, 500);
    return () => window.clearInterval(timer);
  }, [run.status]);

  const start = useCallback((blocks: RoutineBlock[]) => {
    setRun({
      status: "running",
      blocks,
      index: 0,
      done: blocks.map(() => 0),
      startedAt: new Date().toISOString(),
    });
  }, []);

  const pause = useCallback(() => setRun((r) => (r.status === "running" ? { ...r, status: "paused" } : r)), []);
  const resume = useCallback(() => setRun((r) => (r.status === "paused" ? { ...r, status: "running" } : r)), []);
  const skip = useCallback(
    () =>
      setRun((r) => {
        if (r.status !== "running" && r.status !== "paused") return r;
        const index = r.index + 1;
        return index >= r.blocks.length ? { ...r, status: "finished" } : { ...r, index };
      }),
    [],
  );
  const discard = useCallback(() => setRun(IDLE), []);

  const finish = useCallback(
    async (notes: string) => {
      const durationSec = Math.round(run.done.reduce((sum, s) => sum + s, 0));
      const blocks: PracticeBlockLog[] = run.blocks.map((b, i) => ({
        name: b.name,
        plannedSec: b.minutes * 60,
        doneSec: Math.round(run.done[i] ?? 0),
      }));
      if (durationSec > 0) {
        await sessionsRepo.create({
          startedAt: run.startedAt ?? new Date().toISOString(),
          durationSec,
          blocks: JSON.stringify(blocks),
          notes: notes.trim(),
        });
        setSavedCount((c) => c + 1);
      }
      setRun(IDLE);
    },
    [run],
  );

  const totalDone = run.done.reduce((sum, s) => sum + s, 0);
  const totalPlanned = run.blocks.reduce((sum, b) => sum + b.minutes * 60, 0);
  const current = run.status === "running" || run.status === "paused" ? (run.blocks[run.index] ?? null) : null;
  const remainingInBlock = current ? current.minutes * 60 - (run.done[run.index] ?? 0) : 0;

  return (
    <PracticeContext.Provider
      value={{
        ...run,
        totalDone,
        totalPlanned,
        current,
        remainingInBlock,
        savedCount,
        start,
        pause,
        resume,
        skip,
        finish,
        discard,
      }}
    >
      {children}
    </PracticeContext.Provider>
  );
}

export function usePractice(): PracticeApi {
  const ctx = useContext(PracticeContext);
  if (!ctx) throw new Error("usePractice debe usarse dentro de PracticeProvider");
  return ctx;
}
