import { BookOpen, CheckCircle2, Circle, Ear, Gift, ListChecks, MessagesSquare, PencilLine, Sparkles } from "lucide-react";
import { useEffect, useState, type ComponentType } from "react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { GlassCard } from "../../components/ui/GlassCard";
import { Dialogues } from "./DialoguePlayer";
import { Dictation, Flashcards, GapFill, Quiz } from "./Exercises";
import { claimMission, levelFor, missionsForDay, type MissionKind } from "./missions";
import { stopSpeaking, warmUpVoices } from "./speech";
import { useEnglishStore, type EnglishStore } from "./useEnglishStore";

type TabId = "missions" | "flashcards" | "quiz" | "dictation" | "gap" | "dialogue";

const TABS: { id: TabId; label: string; icon: ComponentType<{ size?: number }> }[] = [
  { id: "missions", label: "Misiones", icon: ListChecks },
  { id: "flashcards", label: "Tarjetas", icon: BookOpen },
  { id: "quiz", label: "Quiz", icon: Sparkles },
  { id: "dictation", label: "Dictado", icon: Ear },
  { id: "gap", label: "Completar", icon: PencilLine },
  { id: "dialogue", label: "Conversaciones", icon: MessagesSquare },
];

/** La misión de narrar la práctica no tiene pestaña: se marca a mano. */
const KIND_TAB: Record<MissionKind, TabId | null> = {
  flashcards: "flashcards",
  quiz: "quiz",
  dictation: "dictation",
  gap: "gap",
  dialogue: "dialogue",
  guitar: null,
};

export function EnglishPage() {
  const store = useEnglishStore();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.id === params.get("tab"))?.id ?? "missions") as TabId;
  const setTab = (id: TabId) => setParams(id === "missions" ? {} : { tab: id }, { replace: true });
  const { level, into, need } = levelFor(store.progress.xp);

  useEffect(() => {
    warmUpVoices();
    return () => stopSpeaking();
  }, []);

  useEffect(() => stopSpeaking(), [tab]);

  return (
    <div>
      <PageHeader
        title="Inglés"
        description="Vocabulario de guitarrista, ejercicios cortos y conversaciones de la vida musical."
        actions={
          <div className="w-44 text-right">
            <p className="text-sm font-medium">Nivel {level}</p>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-accent" style={{ width: `${(into / need) * 100}%` }} />
            </div>
            <p className="mt-1 text-[11px] text-ink-muted">
              {into} / {need} XP
            </p>
          </div>
        }
      />

      <div className="mb-5 flex flex-wrap gap-1 rounded-lg bg-black/20 p-1">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
              tab === id ? "bg-white text-neutral-900" : "text-ink-soft hover:text-ink"
            }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {store.loading ? (
        <p className="text-sm text-ink-muted">Cargando tu progreso…</p>
      ) : (
        <>
          {tab === "missions" && <Missions store={store} onOpen={setTab} />}
          {tab === "flashcards" && <Flashcards store={store} />}
          {tab === "quiz" && <Quiz store={store} />}
          {tab === "dictation" && <Dictation store={store} />}
          {tab === "gap" && <GapFill store={store} />}
          {tab === "dialogue" && <Dialogues store={store} />}
        </>
      )}
    </div>
  );
}

function Missions({ store, onOpen }: { store: EnglishStore; onOpen: (tab: TabId) => void }) {
  const [day] = useState(store.today);
  const missions = missionsForDay(day);
  const done = store.progress.daily[day] ?? {};
  const claimed = store.progress.claimed[day] ?? [];

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">Tres misiones nuevas cada día. Al completarlas cobras la experiencia y subes de nivel.</p>
      <div className="grid gap-3 md:grid-cols-3">
        {missions.map((mission) => {
          const count = done[mission.id] ?? 0;
          const complete = count >= mission.goal;
          const isClaimed = claimed.includes(mission.id);
          const target = KIND_TAB[mission.kind];
          return (
            <GlassCard key={mission.id} className="flex flex-col gap-3">
              <div className="flex items-start gap-2">
                {complete ? (
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-300" />
                ) : (
                  <Circle size={18} className="mt-0.5 shrink-0 text-ink-muted" />
                )}
                <div>
                  <h3 className="font-medium">{mission.title}</h3>
                  <p className="text-sm text-ink-soft">{mission.detail}</p>
                </div>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-accent" style={{ width: `${(count / mission.goal) * 100}%` }} />
              </div>
              <div className="mt-auto flex items-center justify-between gap-2">
                <span className="text-xs text-ink-muted">
                  {count} / {mission.goal} · {mission.xp} XP
                </span>
                {isClaimed ? (
                  <span className="text-xs text-emerald-300">Cobrada</span>
                ) : complete ? (
                  <Button onClick={() => store.saveProgress(claimMission(store.progress, day, mission))}>
                    <Gift size={15} /> Cobrar
                  </Button>
                ) : target ? (
                  <Button variant="ghost" onClick={() => onOpen(target)}>
                    Ir
                  </Button>
                ) : (
                  <Button variant="ghost" onClick={() => store.track(mission.kind)}>
                    Ya lo hice
                  </Button>
                )}
              </div>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
