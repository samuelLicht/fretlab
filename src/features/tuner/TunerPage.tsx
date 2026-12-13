import { Mic, MicOff } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { Labeled, Select } from "../../components/ui/Field";
import { GlassCard } from "../../components/ui/GlassCard";
import { frequencyToNote, nearestString, STANDARD_TUNING } from "./notes";
import { useAudioInputs, useTuner } from "./useTuner";

const IN_TUNE_CENTS = 5;

export function TunerPage() {
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const tuner = useTuner(deviceId);
  const inputs = useAudioInputs(tuner.listening);

  const note = tuner.frequency ? frequencyToNote(tuner.frequency) : null;
  const target = tuner.frequency ? nearestString(tuner.frequency) : null;
  const cents = note?.cents ?? 0;
  const inTune = note !== null && Math.abs(cents) <= IN_TUNE_CENTS;

  return (
    <>
      <PageHeader
        title="Afinador"
        description="Pon el micrófono del PC frente al ampli y toca una cuerda al aire."
        actions={
          tuner.listening ? (
            <Button variant="ghost" className="glass-card" onClick={tuner.stop}>
              <MicOff size={16} /> Detener
            </Button>
          ) : (
            <Button onClick={tuner.start}>
              <Mic size={16} /> Escuchar
            </Button>
          )
        }
      />

      {tuner.error && <p className="mb-4 text-sm text-red-300">{tuner.error}</p>}

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <GlassCard className="flex flex-col items-center gap-8 py-12">
          <div className="text-center">
            <div className={`text-8xl font-light transition-colors ${inTune ? "text-accent" : "text-ink"}`}>
              {note ? note.name : "–"}
              <span className="ml-1 align-top text-3xl text-ink-muted">{note?.octave ?? ""}</span>
            </div>
            <div className="mt-2 text-sm text-ink-soft tabular-nums">
              {tuner.frequency ? `${tuner.frequency.toFixed(1)} Hz` : tuner.listening ? "Toca una cuerda" : "Pulsa Escuchar"}
            </div>
          </div>

          <div className="relative h-10 w-full max-w-md">
            <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
            {[-50, -25, 0, 25, 50].map((c) => (
              <div
                key={c}
                className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-white/25"
                style={{ left: `${50 + c}%` }}
              />
            ))}
            {note && (
              <div
                className={`absolute top-0 h-10 w-1 -translate-x-1/2 rounded-full transition-[left] duration-100 ${
                  inTune ? "bg-accent" : "bg-ink"
                }`}
                style={{ left: `${50 + Math.max(-50, Math.min(50, cents))}%` }}
              />
            )}
            <div className="absolute -bottom-5 left-0 text-[10px] text-ink-muted">Bemol</div>
            <div className="absolute -bottom-5 right-0 text-[10px] text-ink-muted">Sostenido</div>
          </div>

          <div className="mt-4 flex gap-2">
            {STANDARD_TUNING.map((s) => (
              <div
                key={s.number}
                className={`grid h-12 w-12 place-items-center rounded-xl text-sm transition-colors ${
                  target?.string.number === s.number
                    ? Math.abs(target.cents) <= IN_TUNE_CENTS
                      ? "bg-accent text-neutral-900"
                      : "bg-white text-neutral-900"
                    : "bg-white/6 text-ink-soft"
                }`}
              >
                {s.label}
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="flex flex-col gap-4">
          <Labeled label="Micrófono">
            <Select value={deviceId ?? ""} onChange={(e) => setDeviceId(e.target.value || null)}>
              <option value="">Predeterminado</option>
              {inputs.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Micrófono ${i + 1}`}
                </option>
              ))}
            </Select>
          </Labeled>
          <div>
            <div className="mb-1.5 text-xs font-medium text-ink-soft">Nivel de entrada</div>
            <div className="h-2 overflow-hidden rounded-full bg-white/8">
              <div
                className="h-full rounded-full bg-ink transition-[width] duration-75"
                style={{ width: `${Math.min(100, tuner.level * 400)}%` }}
              />
            </div>
          </div>
          <p className="text-xs leading-relaxed text-ink-muted">
            Consejo: baja el gain del Champion II y usa una voz limpia (Tweed o '65 Deluxe) para que la lectura sea más
            estable.
          </p>
        </GlassCard>
      </div>
    </>
  );
}
