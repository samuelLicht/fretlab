import { CheckCircle2, Circle, CircleDot, Copy, Gauge, SlidersHorizontal, Trophy } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { GlassCard } from "../../components/ui/GlassCard";
import { notify } from "../../lib/confirm";
import { lessonProgressRepo, presetsRepo } from "../../lib/repository";
import { matchesQuery, useSearch } from "../../lib/search";
import type { LessonProgress } from "../../lib/types";
import { useCollection } from "../../lib/useCollection";
import { AMP_MODEL, DEFAULT_SETTINGS, effectName, normalizeSettings, voiceName } from "../amp/champion2";
import { EDITOR_DRAFT_KEY } from "../tabs/TabEditorPage";
import { PlayerControls, ScoreSheet } from "../tabs/PlayerControls";
import { useAlphaTab } from "../tabs/useAlphaTab";
import { CATEGORY_ORDER, findLesson, LESSONS, lessonTex, nextLesson, type Lesson } from "./lessons";

const LEVELS = ["", "Básico", "Intermedio", "Avanzado"];

export function LessonsPage() {
  const progress = useCollection(lessonProgressRepo);
  const { query } = useSearch();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const player = useAlphaTab();

  const byLesson = useMemo(() => new Map(progress.items.map((p) => [p.lessonId, p])), [progress.items]);
  const mastered = useMemo(
    () => new Set(progress.items.filter((p) => p.status === "mastered").map((p) => p.lessonId)),
    [progress.items],
  );
  const suggested = nextLesson(mastered);
  const lesson = findLesson(params.get("id") ?? "") ?? suggested ?? LESSONS[0];
  const record = byLesson.get(lesson.id);

  const [bpm, setBpm] = useState(lesson.startBpm);
  useEffect(() => {
    setBpm(record?.bestBpm ? Math.min(record.bestBpm, lesson.targetBpm) : lesson.startBpm);
    // Solo al cambiar de lección.
  }, [lesson.id, progress.loading]);

  useEffect(() => {
    const timer = window.setTimeout(() => player.load(lessonTex(lesson, bpm)), 250);
    return () => window.clearTimeout(timer);
  }, [lesson, bpm]);

  const upsert = async (patch: Partial<Pick<LessonProgress, "status" | "bestBpm">>) => {
    const input = {
      lessonId: lesson.id,
      status: patch.status ?? record?.status ?? "learning",
      bestBpm: patch.bestBpm !== undefined ? patch.bestBpm : (record?.bestBpm ?? null),
    };
    if (record) await lessonProgressRepo.update(record.id, input);
    else await lessonProgressRepo.create(input);
    await progress.reload();
  };

  const logTempo = async () => {
    const best = Math.max(bpm, record?.bestBpm ?? 0);
    const reached = best >= lesson.targetBpm;
    await upsert({ bestBpm: best, status: reached ? "mastered" : record?.status });
    if (reached && record?.status !== "mastered") {
      await notify(`¡Llegaste a ${lesson.targetBpm} BPM! Marqué "${lesson.title}" como dominada.`);
    } else {
      setBpm(Math.min(bpm + 5, lesson.targetBpm + 20));
    }
  };

  const toggleMastered = () => upsert({ status: record?.status === "mastered" ? "learning" : "mastered" });

  const saveTone = async () => {
    const settings = normalizeSettings({ ...DEFAULT_SETTINGS, ...lesson.tone });
    await presetsRepo.create({
      songId: null,
      name: `Lección: ${lesson.title}`,
      ampModel: AMP_MODEL,
      settings: JSON.stringify(settings),
      notes: "Tono sugerido por la lección. Ajusta Volume según tu cuarto.",
    });
    await notify("Guardé el tono como preset. Lo encuentras en Ampli.");
  };

  const copyToTabs = () => {
    sessionStorage.setItem(EDITOR_DRAFT_KEY, lessonTex(lesson, bpm));
    navigate("/tabs/editor");
  };

  const visible = (l: Lesson) => matchesQuery(query, l.title, l.category, l.summary);
  const doneCount = mastered.size;
  const pct = Math.round(
    Math.min(1, Math.max(0, (bpm - lesson.startBpm) / (lesson.targetBpm - lesson.startBpm))) * 100,
  );

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Lecciones"
        description={`Ejercicios para ir del metrónomo lento al tempo real. Dominadas: ${doneCount} de ${LESSONS.length}.`}
      />

      <div className="flex min-h-0 flex-1 gap-4">
        <aside className="flex w-64 shrink-0 flex-col gap-4 overflow-y-auto pr-1">
          {CATEGORY_ORDER.map((category) => {
            const items = LESSONS.filter((l) => l.category === category && visible(l));
            if (items.length === 0) return null;
            return (
              <div key={category} className="flex flex-col gap-1.5">
                <h2 className="px-1 text-[11px] uppercase tracking-[0.2em] text-ink-muted">{category}</h2>
                {items.map((l) => {
                  const p = byLesson.get(l.id);
                  const Icon = p?.status === "mastered" ? CheckCircle2 : p ? CircleDot : Circle;
                  return (
                    <button
                      key={l.id}
                      onClick={() => setParams({ id: l.id })}
                      className={`glass-card flex items-start gap-2 px-3 py-2.5 text-left ${
                        l.id === lesson.id ? "!bg-white/14" : "hover:bg-white/8"
                      }`}
                    >
                      <Icon
                        size={16}
                        className={`mt-0.5 shrink-0 ${p?.status === "mastered" ? "text-accent" : "text-ink-muted"}`}
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium leading-snug">{l.title}</span>
                        <span className="block text-xs text-ink-muted">
                          {LEVELS[l.level]}
                          {p?.bestBpm ? ` · récord ${p.bestBpm} BPM` : ""}
                          {suggested?.id === l.id ? " · sigue esta" : ""}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </aside>

        <section className="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto">
          <GlassCard className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <span>{lesson.category}</span>·<span>{LEVELS[lesson.level]}</span>
                {record?.status === "mastered" && (
                  <span className="inline-flex items-center gap-1 text-accent">
                    <Trophy size={12} /> Dominada
                  </span>
                )}
              </div>
              <h2 className="mt-1 text-lg font-semibold">{lesson.title}</h2>
              <p className="mt-1 text-sm text-ink-soft">{lesson.summary}</p>
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-ink-soft">
                {lesson.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-ink-muted">Tempo de práctica</span>
                  <span className="text-2xl font-semibold tabular-nums">
                    {bpm} <span className="text-xs font-normal text-ink-muted">BPM</span>
                  </span>
                </div>
                <input
                  type="range"
                  min={Math.max(30, lesson.startBpm - 20)}
                  max={lesson.targetBpm + 20}
                  step={5}
                  value={bpm}
                  onChange={(e) => setBpm(Number(e.target.value))}
                  className="w-full accent-[#e8b46a]"
                  aria-label="Tempo de práctica"
                />
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-1 flex justify-between text-[11px] text-ink-muted">
                  <span>Empieza en {lesson.startBpm}</span>
                  <span>Meta {lesson.targetBpm}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={logTempo}>
                  <Gauge size={16} /> Me salió limpio
                </Button>
                <Button variant="ghost" onClick={toggleMastered}>
                  {record?.status === "mastered" ? "Volver a practicar" : "Marcar dominada"}
                </Button>
              </div>

              <div className="rounded-xl bg-white/5 p-3 text-xs text-ink-soft">
                <div className="mb-1 flex items-center gap-1.5 text-ink">
                  <SlidersHorizontal size={13} /> Tono sugerido en tu Champion II
                </div>
                Voz {lesson.tone.voice} ({voiceName(lesson.tone.voice)}), Gain {lesson.tone.gain}, efecto{" "}
                {effectName(lesson.tone.fxSelect)}.
                <div className="mt-2 flex gap-2">
                  <button className="text-accent hover:underline" onClick={saveTone}>
                    Guardar como preset
                  </button>
                  <button className="inline-flex items-center gap-1 text-accent hover:underline" onClick={copyToTabs}>
                    <Copy size={12} /> Copiar a mis tabs
                  </button>
                </div>
              </div>
            </div>
          </GlassCard>

          <PlayerControls player={player} empty={false} />
          {player.info.error && <p className="text-sm text-red-300">{player.info.error}</p>}
          <div className="flex min-h-[22rem] flex-1 flex-col">
            <ScoreSheet player={player} />
          </div>
        </section>
      </div>
    </div>
  );
}
