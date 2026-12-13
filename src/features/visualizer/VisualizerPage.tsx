import { FileAudio, Maximize2, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { Select } from "../../components/ui/Field";
import { pickFile } from "../../lib/files";
import { NOTE_NAMES } from "../tuner/notes";
import { useAudioInputs } from "../tuner/useTuner";
import { AudioEngine, BAR_COUNT } from "./audioEngine";
import { createVisualizer, MODES, type VisualMode, type Visualizer } from "./scene";

const NOTE_ES: Record<string, string> = {
  C: "Do",
  "C#": "Do#",
  D: "Re",
  "D#": "Re#",
  E: "Mi",
  F: "Fa",
  "F#": "Fa#",
  G: "Sol",
  "G#": "Sol#",
  A: "La",
  "A#": "La#",
  B: "Si",
};

const AUDIO_FILTER = { name: "Audio", extensions: ["mp3", "wav", "ogg", "flac", "m4a"] };

export function VisualizerPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef(new AudioEngine());
  const vizRef = useRef<Visualizer | null>(null);
  const sensitivityRef = useRef(1.2);

  const [mode, setMode] = useState<VisualMode>("orb");
  const [source, setSource] = useState<"mic" | "file" | null>(null);
  const [fileName, setFileName] = useState("");
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [sensitivity, setSensitivity] = useState(1.2);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const inputs = useAudioInputs(source);

  sensitivityRef.current = sensitivity;

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    let viz: Visualizer;
    try {
      viz = createVisualizer(canvas, BAR_COUNT);
    } catch {
      setWebglFailed(true);
      return;
    }
    vizRef.current = viz;
    viz.setMode("orb");

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      viz.resize(width, height);
    });
    observer.observe(stage);

    let raf = 0;
    let lastNote: number | null = null;
    const start = performance.now();
    const loop = () => {
      const frame = engineRef.current.frame(sensitivityRef.current);
      viz.render(frame, (performance.now() - start) / 1000);
      if (frame.pitchClass !== lastNote) {
        lastNote = frame.pitchClass;
        setNote(lastNote === null ? null : NOTE_ES[NOTE_NAMES[lastNote]]);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const engine = engineRef.current;
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      engine.stop();
      viz.dispose();
      vizRef.current = null;
    };
  }, []);

  useEffect(() => vizRef.current?.setMode(mode), [mode]);

  const startMic = async (id: string | null = deviceId) => {
    setError(null);
    try {
      await engineRef.current.useMicrophone(id);
      setSource("mic");
    } catch {
      setSource(null);
      setError("No pude abrir el micrófono. Revisa el permiso en Windows: Configuración > Privacidad > Micrófono.");
    }
  };

  const startFile = async () => {
    const file = await pickFile(AUDIO_FILTER);
    if (!file) return;
    setError(null);
    try {
      await engineRef.current.useFile(file.bytes);
      setFileName(file.name);
      setSource("file");
    } catch {
      setSource(null);
      setError("No pude leer ese archivo de audio.");
    }
  };

  const stop = () => {
    engineRef.current.stop();
    setSource(null);
  };

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Visualizador"
        description="Formas 3D que reaccionan a tu guitarra. El color sigue la nota que estás tocando."
      />

      <div ref={stageRef} className="relative min-h-[26rem] flex-1 overflow-hidden rounded-2xl bg-black/40">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

        {webglFailed && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-ink-soft">
            Tu equipo no pudo iniciar gráficos 3D (WebGL). Actualiza el controlador de video e inténtalo de nuevo.
          </div>
        )}

        {note && (
          <div className="pointer-events-none absolute right-5 top-4 text-right">
            <div className="text-4xl font-semibold">{note}</div>
            <div className="text-xs text-ink-muted">nota detectada</div>
          </div>
        )}

        <div className="glass-card absolute bottom-4 left-1/2 flex max-w-[95%] -translate-x-1/2 flex-wrap items-center gap-2 px-3 py-2">
          <div className="flex rounded-lg bg-white/6 p-0.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`rounded-md px-3 py-1 text-xs transition-colors ${
                  mode === m.id ? "bg-white text-neutral-900" : "text-ink-soft hover:text-ink"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {source === null ? (
            <>
              <Button className="!py-1.5" onClick={() => startMic()}>
                <Mic size={15} /> Micrófono
              </Button>
              <Button variant="ghost" className="!py-1.5" onClick={startFile}>
                <FileAudio size={15} /> Archivo
              </Button>
            </>
          ) : (
            <>
              {source === "mic" && inputs.length > 1 && (
                <Select
                  className="!py-1 text-xs"
                  value={deviceId ?? ""}
                  onChange={(e) => {
                    const id = e.target.value || null;
                    setDeviceId(id);
                    void startMic(id);
                  }}
                  aria-label="Micrófono"
                >
                  <option value="">Micrófono predeterminado</option>
                  {inputs.map((d, i) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || `Micrófono ${i + 1}`}
                    </option>
                  ))}
                </Select>
              )}
              {source === "file" && <span className="max-w-40 truncate text-xs text-ink-soft">{fileName}</span>}
              <Button variant="ghost" className="!py-1.5" onClick={stop}>
                <Square size={15} /> Detener
              </Button>
            </>
          )}

          <label className="flex items-center gap-2 text-xs text-ink-muted">
            Sensibilidad
            <input
              type="range"
              min={0.4}
              max={3}
              step={0.1}
              value={sensitivity}
              onChange={(e) => setSensitivity(Number(e.target.value))}
              className="w-24 accent-[#e8b46a]"
            />
          </label>

          <button
            className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-white/8 hover:text-ink"
            onClick={() => void stageRef.current?.requestFullscreen()}
            aria-label="Pantalla completa"
            title="Pantalla completa"
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
    </div>
  );
}
