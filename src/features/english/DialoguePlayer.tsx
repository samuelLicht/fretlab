import { ArrowLeft, Languages, MessagesSquare, RotateCcw, Trophy } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui/Button";
import { GlassCard } from "../../components/ui/GlassCard";
import { DIALOGUES, maxScore, type Dialogue, type DialogueOption } from "./dialogues";
import { SpeakButton } from "./Exercises";
import { speak } from "./speech";
import type { EnglishStore } from "./useEnglishStore";

const LEVELS = ["", "Básico", "Intermedio", "Avanzado"];

interface Turn {
  speaker: string;
  en: string;
  es: string;
  mine: boolean;
  feedback?: string;
  best?: boolean;
}

export function Dialogues({ store }: { store: EnglishStore }) {
  const [active, setActive] = useState<Dialogue | null>(null);

  if (active) return <DialogueRun key={active.id} dialogue={active} store={store} onExit={() => setActive(null)} />;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {DIALOGUES.map((d) => {
        const best = store.progress.dialoguesDone[d.id];
        return (
          <GlassCard key={d.id} className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">{d.title}</h3>
              <span className="text-[11px] text-ink-muted">{LEVELS[d.level]}</span>
            </div>
            <p className="flex-1 text-sm text-ink-soft">{d.scene}</p>
            <div className="flex items-center justify-between">
              <span className="text-xs text-ink-muted">
                {best !== undefined ? `Mejor puntaje: ${best} de ${maxScore(d)}` : "Sin intentar"}
              </span>
              <Button onClick={() => setActive(d)}>
                <MessagesSquare size={15} /> {best !== undefined ? "Repetir" : "Empezar"}
              </Button>
            </div>
          </GlassCard>
        );
      })}
    </div>
  );
}

function DialogueRun({ dialogue, store, onExit }: { dialogue: Dialogue; store: EnglishStore; onExit: () => void }) {
  const startNode = dialogue.nodes.find((n) => n.id === dialogue.start)!;
  const [nodeId, setNodeId] = useState<string | null>(startNode.id);
  const [turns, setTurns] = useState<Turn[]>([{ speaker: startNode.speaker, en: startNode.en, es: startNode.es, mine: false }]);
  const [score, setScore] = useState(0);
  const [showEs, setShowEs] = useState(false);
  const node = nodeId ? dialogue.nodes.find((n) => n.id === nodeId) : undefined;
  const total = maxScore(dialogue);

  const choose = (option: DialogueOption) => {
    const nextScore = score + (option.best ? 1 : 0);
    setScore(nextScore);
    const mine: Turn = { speaker: "You", en: option.en, es: option.es, mine: true, feedback: option.feedback, best: option.best };
    const nextNode = option.next ? dialogue.nodes.find((n) => n.id === option.next) : undefined;
    setTurns((t) => [
      ...t,
      mine,
      ...(nextNode ? [{ speaker: nextNode.speaker, en: nextNode.en, es: nextNode.es, mine: false }] : []),
    ]);
    setNodeId(nextNode?.id ?? null);
    if (nextNode) speak(nextNode.en);
    else store.finishDialogue(dialogue.id, nextScore);
  };

  const restart = () => {
    setNodeId(startNode.id);
    setTurns([{ speaker: startNode.speaker, en: startNode.en, es: startNode.es, mine: false }]);
    setScore(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" onClick={onExit}>
          <ArrowLeft size={15} /> Conversaciones
        </Button>
        <div className="flex items-center gap-3">
          <span className="text-xs text-ink-muted">{dialogue.title}</span>
          <Button variant="ghost" onClick={() => setShowEs((v) => !v)}>
            <Languages size={15} /> {showEs ? "Ocultar español" : "Ver en español"}
          </Button>
        </div>
      </div>

      <GlassCard className="space-y-3">
        <p className="text-xs text-ink-muted">{dialogue.scene}</p>
        {turns.map((turn, i) => (
          <div key={i} className={`flex flex-col ${turn.mine ? "items-end" : "items-start"}`}>
            <div
              className={`flex max-w-[85%] items-start gap-1 rounded-xl px-3 py-2 text-sm ${
                turn.mine ? "bg-white/12" : "bg-black/20"
              }`}
            >
              <div>
                <p className="text-[11px] text-ink-muted">{turn.speaker}</p>
                <p>{turn.en}</p>
                {showEs && <p className="text-ink-muted">{turn.es}</p>}
              </div>
              <SpeakButton text={turn.en} className="!h-7 !w-7" />
            </div>
            {turn.feedback && (
              <p className={`mt-1 max-w-[85%] text-xs ${turn.best ? "text-emerald-300" : "text-amber-200"}`}>{turn.feedback}</p>
            )}
          </div>
        ))}
      </GlassCard>

      {node ? (
        <div className="space-y-2">
          <p className="text-xs text-ink-muted">Elige tu respuesta:</p>
          {node.options.map((option) => (
            <button
              key={option.en}
              onClick={() => choose(option)}
              className="flex w-full items-center justify-between gap-3 rounded-lg border border-glass-line px-4 py-3 text-left text-sm hover:bg-white/8"
            >
              <span>
                {option.en}
                {showEs && <span className="block text-ink-muted">{option.es}</span>}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <GlassCard className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm">
            <Trophy size={16} className="text-accent" /> {score} de {total} respuestas ideales
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={restart}>
              <RotateCcw size={15} /> Repetir
            </Button>
            <Button onClick={onExit}>Elegir otra</Button>
          </div>
        </GlassCard>
      )}
    </div>
  );
}
