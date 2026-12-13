import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Flame,
  Pause,
  Play,
  Plus,
  SkipForward,
  Square,
  Trash2,
  Trophy,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { Select, TextArea, TextInput } from "../../components/ui/Field";
import { GlassCard } from "../../components/ui/GlassCard";
import { confirmAction } from "../../lib/confirm";
import { sessionsRepo } from "../../lib/repository";
import type { PracticeBlockLog } from "../../lib/types";
import { useCollection } from "../../lib/useCollection";
import { usePractice } from "./PracticeContext";
import { LINK_OPTIONS, linkBase, linkLabel, loadRoutine, routineMinutes, saveRoutine, type RoutineBlock } from "./routine";
import {
  bestStreak,
  calendarWeeks,
  currentStreak,
  DAILY_GOAL_SEC,
  dayKey,
  formatClock,
  formatDuration,
  secondsByDay,
} from "./stats";

export function PracticePage() {
  const practice = usePractice();
  const sessions = useCollection(sessionsRepo);
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    void sessions.reload();
  }, [practice.savedCount]);

  useEffect(() => {
    if (practice.status === "idle") setFinishing(false);
  }, [practice.status]);

  const showSummary = practice.status === "finished" || finishing;

  return (
    <div className="flex flex-col">
      <PageHeader title="Práctica" description="Tu hora diaria por bloques. Sigue corriendo aunque cambies de pantalla." />
      <div className="grid gap-4 xl:grid-cols-[1.25fr_1fr]">
        <div className="flex flex-col gap-4">
          {practice.status === "idle" && <RoutineEditor />}
          {!showSummary && practice.current && (
            <ActiveSession
              onFinish={() => {
                practice.pause();
                setFinishing(true);
              }}
            />
          )}
          {showSummary && practice.status !== "idle" && (
            <SessionSummary
              onBack={() => {
                practice.resume();
                setFinishing(false);
              }}
            />
          )}
        </div>
        <Stats sessions={sessions.items} onDelete={sessions.reload} />
      </div>
    </div>
  );
}

function RoutineEditor() {
  const practice = usePractice();
  const [blocks, setBlocks] = useState<RoutineBlock[]>(loadRoutine);

  const update = (next: RoutineBlock[]) => {
    setBlocks(next);
    saveRoutine(next);
  };
  const patch = (i: number, change: Partial<RoutineBlock>) =>
    update(blocks.map((b, j) => (j === i ? { ...b, ...change } : b)));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    update(next);
  };
  const total = routineMinutes(blocks);

  return (
    <GlassCard className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold">Rutina de hoy</h2>
          <p className="text-xs text-ink-muted">
            {total} min en {blocks.length} bloques{total !== 60 ? " · la meta diaria es 60 min" : ""}
          </p>
        </div>
        <Button onClick={() => practice.start(blocks)}>
          <Play size={16} /> Empezar
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        {blocks.map((b, i) => (
          <div key={b.id} className="flex items-center gap-2 rounded-xl bg-white/5 p-2">
            <div className="flex flex-col">
              <button className="text-ink-muted hover:text-ink disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Subir">
                <ArrowUp size={13} />
              </button>
              <button
                className="text-ink-muted hover:text-ink disabled:opacity-30"
                disabled={i === blocks.length - 1}
                onClick={() => move(i, 1)}
                aria-label="Bajar"
              >
                <ArrowDown size={13} />
              </button>
            </div>
            <TextInput className="min-w-0 flex-1 !py-1.5" value={b.name} onChange={(e) => patch(i, { name: e.target.value })} />
            <TextInput
              type="number"
              min={1}
              max={120}
              className="w-20 !py-1.5"
              value={b.minutes}
              onChange={(e) => patch(i, { minutes: Math.max(1, Math.min(120, Number(e.target.value) || 1)) })}
              aria-label="Minutos"
            />
            <span className="text-xs text-ink-muted">min</span>
            <Select
              className="w-36 !py-1.5 text-xs"
              value={linkBase(b.link)}
              onChange={(e) => patch(i, { link: e.target.value })}
              aria-label="Pantalla de apoyo"
            >
              {LINK_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
            <button
              className="text-ink-muted hover:text-ink disabled:opacity-30"
              disabled={blocks.length === 1}
              onClick={() => update(blocks.filter((_, j) => j !== i))}
              aria-label="Quitar bloque"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
      <Button
        variant="ghost"
        className="self-start"
        onClick={() => update([...blocks, { id: `block-${Date.now()}`, name: "Nuevo bloque", minutes: 5, link: "/metronomo" }])}
      >
        <Plus size={16} /> Añadir bloque
      </Button>
    </GlassCard>
  );
}

function ActiveSession({ onFinish }: { onFinish: () => void }) {
  const practice = usePractice();
  const navigate = useNavigate();
  const block = practice.current!;
  const blockPct = 1 - practice.remainingInBlock / (block.minutes * 60);
  const totalPct = practice.totalPlanned ? practice.totalDone / practice.totalPlanned : 0;
  const running = practice.status === "running";
  const label = linkLabel(block.link);

  const R = 88;
  const C = 2 * Math.PI * R;

  return (
    <GlassCard className="flex flex-col items-center gap-5 py-8">
      <div className="text-xs uppercase tracking-[0.25em] text-ink-muted">
        Bloque {practice.index + 1} de {practice.blocks.length}
      </div>
      <div className="relative grid place-items-center">
        <svg width="220" height="220" viewBox="0 0 220 220" className="-rotate-90">
          <circle cx="110" cy="110" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
          <circle
            cx="110"
            cy="110"
            r={R}
            fill="none"
            stroke="#e8b46a"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - blockPct)}
            style={{ transition: "stroke-dashoffset 0.5s linear" }}
          />
        </svg>
        <div className="absolute text-center">
          <div className="text-5xl font-semibold tabular-nums">{formatClock(practice.remainingInBlock)}</div>
          <div className="mt-1 text-sm text-ink-soft">{block.name}</div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={running ? practice.pause : practice.resume}>
          {running ? <Pause size={16} /> : <Play size={16} />} {running ? "Pausar" : "Seguir"}
        </Button>
        <Button variant="ghost" className="glass-card" onClick={practice.skip}>
          <SkipForward size={16} /> Siguiente bloque
        </Button>
        <Button variant="ghost" onClick={onFinish}>
          <Square size={16} /> Terminar
        </Button>
        {label && (
          <Button variant="ghost" onClick={() => navigate(block.link)}>
            <ExternalLink size={16} /> Abrir {label}
          </Button>
        )}
      </div>

      <div className="w-full max-w-md">
        <div className="mb-1 flex justify-between text-xs text-ink-muted">
          <span>{formatDuration(practice.totalDone)} hechos</span>
          <span>de {formatDuration(practice.totalPlanned)}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-accent" style={{ width: `${Math.round(totalPct * 100)}%` }} />
        </div>
        <ul className="mt-4 space-y-1 text-sm">
          {practice.blocks.map((b, i) => (
            <li key={b.id} className={`flex items-center gap-2 ${i === practice.index ? "text-ink" : "text-ink-muted"}`}>
              {i < practice.index ? (
                <CheckCircle2 size={14} className="text-accent" />
              ) : (
                <span className={`h-2 w-2 rounded-full ${i === practice.index ? "bg-accent" : "bg-white/20"}`} />
              )}
              <span className="flex-1">{b.name}</span>
              <span className="tabular-nums text-xs">{b.minutes} min</span>
            </li>
          ))}
        </ul>
      </div>
    </GlassCard>
  );
}

function SessionSummary({ onBack }: { onBack: () => void }) {
  const practice = usePractice();
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    await practice.finish(notes);
    setSaving(false);
  };
  const discard = async () => {
    if (await confirmAction("¿Descartar esta sesión sin guardarla?")) practice.discard();
  };

  return (
    <GlassCard className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Trophy className="text-accent" />
        <div>
          <h2 className="font-semibold">
            {practice.status === "finished" ? "¡Rutina completa!" : "Terminar sesión"}
          </h2>
          <p className="text-sm text-ink-soft">Practicaste {formatDuration(practice.totalDone)}.</p>
        </div>
      </div>
      <TextArea
        placeholder="¿Qué salió bien? ¿Qué toca repasar mañana?"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={discard}>
          Descartar
        </Button>
        {practice.status !== "finished" && (
          <Button variant="ghost" className="glass-card" onClick={onBack}>
            Seguir practicando
          </Button>
        )}
        <Button disabled={saving} onClick={save}>
          Guardar sesión
        </Button>
      </div>
    </GlassCard>
  );
}

function Stats({
  sessions,
  onDelete,
}: {
  sessions: { id: number; startedAt: string; durationSec: number; blocks: string; notes: string }[];
  onDelete: () => Promise<void>;
}) {
  const today = new Date();
  const streak = currentStreak(sessions, today);
  const best = bestStreak(sessions);
  const byDay = useMemo(() => secondsByDay(sessions), [sessions]);
  const todaySec = byDay.get(dayKey(today)) ?? 0;
  const weeks = useMemo(() => calendarWeeks(sessions, 14), [sessions]);
  const weekSec = weeks[weeks.length - 1].reduce((sum, d) => sum + d.seconds, 0);
  const totalSec = sessions.reduce((sum, s) => sum + s.durationSec, 0);

  const remove = async (id: number) => {
    if (!(await confirmAction("¿Borrar esta sesión del historial?"))) return;
    await sessionsRepo.remove(id);
    await onDelete();
  };

  const shade = (sec: number) => {
    if (sec <= 0) return "bg-white/6";
    const ratio = sec / DAILY_GOAL_SEC;
    if (ratio >= 1) return "bg-accent";
    if (ratio >= 0.5) return "bg-accent/60";
    return "bg-accent/30";
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <GlassCard>
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <Flame size={13} className="text-accent" /> Racha
          </div>
          <div className="mt-1 text-3xl font-semibold tabular-nums">{streak}</div>
          <div className="text-xs text-ink-muted">
            {streak === 1 ? "día" : "días"} · récord {best}
          </div>
        </GlassCard>
        <GlassCard>
          <div className="text-xs text-ink-muted">Hoy</div>
          <div className="mt-1 text-3xl font-semibold tabular-nums">{Math.floor(todaySec / 60)}</div>
          <div className="text-xs text-ink-muted">de 60 min</div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-accent" style={{ width: `${Math.min(100, (todaySec / DAILY_GOAL_SEC) * 100)}%` }} />
          </div>
        </GlassCard>
      </div>

      <GlassCard>
        <div className="mb-3 flex justify-between text-xs text-ink-muted">
          <span>Últimas 14 semanas</span>
          <span>
            Esta semana {formatDuration(weekSec)} · total {formatDuration(totalSec)}
          </span>
        </div>
        <div className="flex gap-1">
          {weeks.map((week) => (
            <div key={week[0].key} className="flex flex-1 flex-col gap-1">
              {week.map((d) => (
                <div
                  key={d.key}
                  title={`${d.key}: ${formatDuration(d.seconds)}`}
                  className={`aspect-square rounded-[4px] ${d.isFuture ? "bg-transparent" : shade(d.seconds)} ${
                    d.isToday ? "ring-1 ring-white/60" : ""
                  }`}
                />
              ))}
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-ink-muted">Un día cuenta para la racha desde 10 minutos.</p>
      </GlassCard>

      <GlassCard className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Sesiones recientes</h3>
        {sessions.length === 0 && <p className="text-sm text-ink-muted">Todavía no hay sesiones guardadas.</p>}
        {sessions.slice(0, 6).map((s) => {
          let blocks: PracticeBlockLog[] = [];
          try {
            blocks = JSON.parse(s.blocks) as PracticeBlockLog[];
          } catch {
            blocks = [];
          }
          return (
            <div key={s.id} className="group flex items-start gap-3 rounded-xl bg-white/5 px-3 py-2">
              <div className="min-w-0 flex-1">
                <div className="text-sm">
                  {new Date(s.startedAt).toLocaleDateString("es-CO", { weekday: "short", day: "numeric", month: "short" })} ·{" "}
                  <span className="text-ink-soft">{formatDuration(s.durationSec)}</span>
                </div>
                <div className="truncate text-xs text-ink-muted">
                  {blocks.filter((b) => b.doneSec > 0).map((b) => b.name).join(", ")}
                </div>
                {s.notes && <div className="mt-0.5 text-xs text-ink-soft">{s.notes}</div>}
              </div>
              <button
                className="hidden text-ink-muted hover:text-ink group-hover:block"
                onClick={() => remove(s.id)}
                aria-label="Borrar sesión"
              >
                <Trash2 size={14} />
              </button>
            </div>
          );
        })}
      </GlassCard>
    </div>
  );
}
