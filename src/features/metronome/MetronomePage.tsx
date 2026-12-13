import { Minus, Play, Plus, Square } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { GlassCard } from "../../components/ui/GlassCard";
import { MetronomeEngine } from "./engine";
import { clampBpm, MAX_BPM, MIN_BPM, tapTempo, type Subdivision } from "./timing";

const SUBDIVISIONS: { value: Subdivision; label: string }[] = [
  { value: 1, label: "Negras" },
  { value: 2, label: "Corcheas" },
  { value: 3, label: "Tresillos" },
  { value: 4, label: "Semicorcheas" },
];

const STORAGE_KEY = "fretlab:metronome";

interface Saved {
  bpm: number;
  beatsPerBar: number;
  subdivision: Subdivision;
  volume: number;
}

const loadSaved = (): Saved => {
  try {
    return { bpm: 90, beatsPerBar: 4, subdivision: 1, volume: 0.8, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") };
  } catch {
    return { bpm: 90, beatsPerBar: 4, subdivision: 1, volume: 0.8 };
  }
};

export function MetronomePage() {
  const [config, setConfig] = useState<Saved>(loadSaved);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);
  const engine = useRef<MetronomeEngine | null>(null);
  const taps = useRef<number[]>([]);
  const configRef = useRef(config);

  useEffect(() => {
    engine.current = new MetronomeEngine(configRef.current, (index, kind) => {
      if (kind !== "sub") setBeat(Math.floor(index / configRef.current.subdivision) % configRef.current.beatsPerBar);
    });
    return () => engine.current?.dispose();
  }, []);

  useEffect(() => {
    configRef.current = config;
    engine.current?.setConfig(config);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        void toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const set = <K extends keyof Saved>(key: K, value: Saved[K]) => setConfig((c) => ({ ...c, [key]: value }));

  const toggle = async () => {
    if (!engine.current) return;
    if (engine.current.running) {
      engine.current.stop();
      setRunning(false);
      setBeat(-1);
    } else {
      await engine.current.start();
      setRunning(true);
    }
  };

  const tap = () => {
    const now = performance.now();
    taps.current = [...taps.current.slice(-7), now];
    const bpm = tapTempo(taps.current);
    if (bpm) set("bpm", bpm);
  };

  return (
    <>
      <PageHeader title="Metrónomo" description="Tempo preciso con acentos. Barra espaciadora para iniciar o parar." />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <GlassCard className="flex flex-col items-center gap-6 py-10">
          <div className="flex items-center gap-6">
            <RoundButton label="Bajar tempo" onClick={() => set("bpm", clampBpm(config.bpm - 1))}>
              <Minus size={18} />
            </RoundButton>
            <div className="text-center">
              <div className="text-7xl font-light tabular-nums tracking-tight">{config.bpm}</div>
              <div className="text-xs uppercase tracking-[0.2em] text-ink-muted">BPM</div>
            </div>
            <RoundButton label="Subir tempo" onClick={() => set("bpm", clampBpm(config.bpm + 1))}>
              <Plus size={18} />
            </RoundButton>
          </div>

          <input
            type="range"
            min={MIN_BPM}
            max={MAX_BPM}
            value={config.bpm}
            onChange={(e) => set("bpm", Number(e.target.value))}
            className="w-full max-w-md accent-white"
            aria-label="Tempo"
          />

          <div className="flex gap-2">
            {Array.from({ length: config.beatsPerBar }, (_, i) => (
              <span
                key={i}
                className={`h-4 w-4 rounded-full transition-colors duration-75 ${
                  beat === i ? (i === 0 ? "bg-accent" : "bg-ink") : "bg-white/12"
                }`}
              />
            ))}
          </div>

          <div className="flex gap-2">
            <Button onClick={toggle} className="min-w-32 justify-center">
              {running ? <Square size={16} /> : <Play size={16} />} {running ? "Parar" : "Iniciar"}
            </Button>
            <Button variant="ghost" className="glass-card min-w-24 justify-center" onClick={tap}>
              Tap
            </Button>
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col gap-5">
          <div>
            <div className="mb-2 text-xs font-medium text-ink-soft">Tiempos por compás</div>
            <div className="flex flex-wrap gap-1.5">
              {[2, 3, 4, 5, 6, 7].map((n) => (
                <Chip key={n} active={config.beatsPerBar === n} onClick={() => set("beatsPerBar", n)}>
                  {n}/4
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-xs font-medium text-ink-soft">Subdivisión</div>
            <div className="flex flex-wrap gap-1.5">
              {SUBDIVISIONS.map((s) => (
                <Chip key={s.value} active={config.subdivision === s.value} onClick={() => set("subdivision", s.value)}>
                  {s.label}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-xs font-medium text-ink-soft">Volumen</div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={config.volume}
              onChange={(e) => set("volume", Number(e.target.value))}
              className="w-full accent-white"
              aria-label="Volumen"
            />
          </div>
        </GlassCard>
      </div>
    </>
  );
}

function RoundButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className="glass-card grid h-11 w-11 place-items-center !rounded-full text-ink-soft hover:text-ink"
    >
      {children}
    </button>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-xs transition-colors ${
        active ? "bg-white text-neutral-900" : "bg-white/6 text-ink-soft hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}
