import { Pause, Play, Repeat, Square, Timer } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "../../components/ui/Button";
import { Select } from "../../components/ui/Field";
import { GlassCard } from "../../components/ui/GlassCard";
import { formatTime } from "./formats";
import type { useAlphaTab } from "./useAlphaTab";

const SPEEDS = [0.5, 0.6, 0.75, 0.9, 1, 1.25];

interface PlayerControlsProps {
  player: ReturnType<typeof useAlphaTab>;
  /** Desactiva los botones cuando no hay nada cargado. */
  empty: boolean;
  /** Velocidad inicial (p. ej. para empezar lento en una lección). */
  initialSpeed?: number;
  children?: ReactNode;
}

/** Barra de reproducción compartida por el visor, el editor y las lecciones. */
export function PlayerControls({ player, empty, initialSpeed = 1, children }: PlayerControlsProps) {
  const [speed, setSpeed] = useState(initialSpeed);
  const [metronome, setMetronome] = useState(false);
  const [countIn, setCountIn] = useState(true);
  const [looping, setLooping] = useState(false);
  const { info } = player;

  useEffect(() => setSpeed(initialSpeed), [initialSpeed]);

  useEffect(() => {
    const api = player.api.current;
    if (!api) return;
    api.playbackSpeed = speed;
    api.metronomeVolume = metronome ? 1 : 0;
    api.countInVolume = countIn ? 1 : 0;
    api.isLooping = looping;
  }, [player.api, speed, metronome, countIn, looping, info.ready]);

  const disabled = !info.ready || empty;

  return (
    <GlassCard className="flex flex-wrap items-center gap-2 !py-2.5">
      <Button
        variant="primary"
        className="!px-3"
        disabled={disabled}
        onClick={() => player.api.current?.playPause()}
        aria-label={info.playing ? "Pausar" : "Reproducir"}
      >
        {info.playing ? <Pause size={16} /> : <Play size={16} />}
      </Button>
      <Button
        variant="ghost"
        className="!px-3"
        disabled={disabled}
        onClick={() => player.api.current?.stop()}
        aria-label="Detener"
      >
        <Square size={16} />
      </Button>
      <span className="w-24 text-xs text-ink-soft tabular-nums">
        {formatTime(info.currentMs)} / {formatTime(info.endMs)}
      </span>
      <Select
        value={speed}
        onChange={(e) => setSpeed(Number(e.target.value))}
        className="!py-1.5 text-xs"
        aria-label="Velocidad"
      >
        {[...new Set([...SPEEDS, initialSpeed])]
          .sort((a, b) => a - b)
          .map((s) => (
            <option key={s} value={s}>
              {Math.round(s * 100)}%
            </option>
          ))}
      </Select>
      {info.tracks.length > 1 && (
        <Select
          onChange={(e) => player.selectTrack(Number(e.target.value))}
          className="!py-1.5 text-xs"
          aria-label="Pista"
        >
          {info.tracks.map((t) => (
            <option key={t.index} value={t.index}>
              {t.name}
            </option>
          ))}
        </Select>
      )}
      <Toggle active={metronome} onClick={() => setMetronome((v) => !v)} label="Metrónomo">
        <Timer size={14} />
      </Toggle>
      <Toggle active={countIn} onClick={() => setCountIn((v) => !v)} label="Cuenta inicial">
        1-2-3-4
      </Toggle>
      <Toggle active={looping} onClick={() => setLooping((v) => !v)} label="Repetir">
        <Repeat size={14} />
      </Toggle>
      {!info.ready && <span className="text-xs text-ink-muted">Cargando sonidos…</span>}
      {children && <div className="ml-auto flex items-center gap-2">{children}</div>}
    </GlassCard>
  );
}

function Toggle({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      title={label}
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
        active ? "bg-white text-neutral-900" : "text-ink-soft hover:bg-white/8"
      }`}
    >
      {children}
    </button>
  );
}

/** Hoja clara donde alphaTab dibuja la partitura. */
export function ScoreSheet({
  player,
  placeholder,
}: {
  player: ReturnType<typeof useAlphaTab>;
  placeholder?: string;
}) {
  return (
    <div ref={player.viewportRef} className="relative min-h-0 flex-1 overflow-auto rounded-2xl bg-[#f4f1ec]">
      {placeholder && (
        <div className="absolute inset-0 grid place-items-center px-6 text-center text-sm text-neutral-500">
          {placeholder}
        </div>
      )}
      <div ref={player.containerRef} className="text-neutral-900" />
    </div>
  );
}
