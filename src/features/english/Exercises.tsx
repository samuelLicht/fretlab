import { Check, Eye, RotateCcw, Volume2, X } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Button } from "../../components/ui/Button";
import { TextInput } from "../../components/ui/Field";
import { GlassCard } from "../../components/ui/GlassCard";
import { diffWords, sameAnswer, wordAccuracy } from "./answers";
import { makeGap, makeQuiz, shuffle, type GapQuestion, type QuizQuestion } from "./questions";
import { speak, speechAvailable } from "./speech";
import { BOX_INTERVALS, deckSummary, dueQueue } from "./srs";
import type { EnglishStore } from "./useEnglishStore";
import { VOCABULARY, type Word } from "./vocabulary";

const byId = new Map(VOCABULARY.map((w) => [w.id, w]));
const ALL_IDS = VOCABULARY.map((w) => w.id);

export function SpeakButton({ text, className = "" }: { text: string; className?: string }) {
  if (!speechAvailable()) return null;
  return (
    <button
      type="button"
      onClick={() => speak(text)}
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-soft hover:bg-white/8 hover:text-ink ${className}`}
      aria-label="Escuchar"
      title="Escuchar"
    >
      <Volume2 size={16} />
    </button>
  );
}

function Score({ ok, total }: { ok: number; total: number }) {
  return (
    <span className="text-xs text-ink-muted">
      {ok} de {total} bien
    </span>
  );
}

/* ---------------- Tarjetas ---------------- */

export function Flashcards({ store }: { store: EnglishStore }) {
  const [queue, setQueue] = useState(() => dueQueue(ALL_IDS, store.deck, store.today));
  const [flipped, setFlipped] = useState(false);
  const [round, setRound] = useState({ ok: 0, total: 0 });
  const summary = deckSummary(ALL_IDS, store.deck);
  const word = queue.length ? byId.get(queue[0]) : undefined;

  const answer = (correct: boolean) => {
    if (!word) return;
    store.reviewCard(word.id, correct);
    setRound((r) => ({ ok: r.ok + (correct ? 1 : 0), total: r.total + 1 }));
    setFlipped(false);
    // Una fallada vuelve al final de la ronda de hoy.
    setQueue((q) => (correct ? q.slice(1) : [...q.slice(1), q[0]]));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-ink-muted">
        <span>{summary.started} de {summary.total} palabras vistas</span>
        <span>{summary.learned} aprendidas (caja 4 o más)</span>
        {round.total > 0 && <Score {...round} />}
      </div>

      {word ? (
        <GlassCard className="flex min-h-64 flex-col items-center justify-center gap-4 text-center">
          <span className="text-[11px] uppercase tracking-wider text-ink-muted">{word.category}</span>
          <div className="flex items-center gap-2">
            <h2 className="text-3xl font-semibold">{word.en}</h2>
            <SpeakButton text={word.en} />
          </div>
          {flipped ? (
            <>
              <p className="text-xl text-accent">{word.es}</p>
              <div className="flex items-start gap-2 text-sm">
                <div>
                  <p className="text-ink">{word.example}</p>
                  <p className="text-ink-muted">{word.exampleEs}</p>
                </div>
                <SpeakButton text={word.example} />
              </div>
              <div className="mt-2 flex gap-2">
                <Button variant="ghost" onClick={() => answer(false)}>
                  <X size={15} /> No me la sabía
                </Button>
                <Button onClick={() => answer(true)}>
                  <Check size={15} /> Me la sabía
                </Button>
              </div>
            </>
          ) : (
            <Button variant="ghost" onClick={() => setFlipped(true)}>
              <Eye size={15} /> Mostrar traducción
            </Button>
          )}
          <span className="text-[11px] text-ink-muted">
            {queue.length} {queue.length === 1 ? "tarjeta pendiente" : "tarjetas pendientes"} hoy
          </span>
        </GlassCard>
      ) : (
        <GlassCard className="flex min-h-48 flex-col items-center justify-center gap-3 text-center">
          <p className="font-medium">No te quedan tarjetas por hoy.</p>
          <p className="max-w-md text-sm text-ink-soft">
            Las que aciertas vuelven en {BOX_INTERVALS.slice(1).join(", ")} días según su caja. Mañana aparecen las que tocan y
            algunas palabras nuevas.
          </p>
          <Button variant="ghost" onClick={() => setQueue(shuffle(ALL_IDS).slice(0, 10))}>
            <RotateCcw size={15} /> Repasar 10 al azar igual
          </Button>
        </GlassCard>
      )}
    </div>
  );
}

/* ---------------- Quiz ---------------- */

export function Quiz({ store }: { store: EnglishStore }) {
  const [question, setQuestion] = useState<QuizQuestion>(() => makeQuiz(pick(), VOCABULARY));
  const [chosen, setChosen] = useState<string | null>(null);
  const [round, setRound] = useState({ ok: 0, total: 0 });

  const choose = (option: string) => {
    if (chosen) return;
    setChosen(option);
    const correct = option === question.answer;
    setRound((r) => ({ ok: r.ok + (correct ? 1 : 0), total: r.total + 1 }));
    if (correct) store.track("quiz");
    if (question.toSpanish) speak(question.word.en);
  };

  const next = () => {
    setChosen(null);
    setQuestion(makeQuiz(pick(question.word.id), VOCABULARY));
  };

  return (
    <div className="space-y-4">
      {round.total > 0 && <Score {...round} />}
      <GlassCard className="space-y-5">
        <div className="flex items-center justify-center gap-2 text-center">
          <p className="text-sm text-ink-muted">{question.toSpanish ? "¿Qué significa?" : "¿Cómo se dice en inglés?"}</p>
        </div>
        <div className="flex items-center justify-center gap-2">
          <h2 className="text-2xl font-semibold">{question.toSpanish ? question.word.en : question.word.es}</h2>
          {question.toSpanish && <SpeakButton text={question.word.en} />}
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {question.options.map((option) => {
            const state = !chosen ? "" : option === question.answer ? "ok" : option === chosen ? "bad" : "";
            return (
              <button
                key={option}
                onClick={() => choose(option)}
                className={`rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                  state === "ok"
                    ? "border-emerald-400/60 bg-emerald-400/15"
                    : state === "bad"
                      ? "border-rose-400/60 bg-rose-400/15"
                      : "border-glass-line hover:bg-white/8"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
        {chosen && (
          <div className="flex items-center justify-between gap-3 text-sm">
            <p className="text-ink-soft">
              {question.word.example} <span className="text-ink-muted">({question.word.exampleEs})</span>
            </p>
            <Button onClick={next}>Siguiente</Button>
          </div>
        )}
      </GlassCard>
    </div>
  );
}

function pick(exclude?: string): Word {
  const pool = VOCABULARY.filter((w) => w.id !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

/* ---------------- Dictado ---------------- */

export function Dictation({ store }: { store: EnglishStore }) {
  const [word, setWord] = useState(() => pick());
  const [text, setText] = useState("");
  const [checked, setChecked] = useState<number | null>(null);
  const [round, setRound] = useState({ ok: 0, total: 0 });
  const available = speechAvailable();

  const check = (e: FormEvent) => {
    e.preventDefault();
    if (checked !== null || !text.trim()) return;
    const accuracy = wordAccuracy(text, word.example);
    setChecked(accuracy);
    const good = accuracy >= 0.8;
    setRound((r) => ({ ok: r.ok + (good ? 1 : 0), total: r.total + 1 }));
    store.track("dictation");
  };

  const next = () => {
    const nextWord = pick(word.id);
    setWord(nextWord);
    setText("");
    setChecked(null);
    speak(nextWord.example, 0.9);
  };

  if (!available) {
    return (
      <GlassCard className="text-sm text-ink-soft">
        Este equipo no tiene voces de texto a voz disponibles. En Windows puedes agregar una voz en inglés desde Configuración,
        Hora e idioma, Voz.
      </GlassCard>
    );
  }

  return (
    <div className="space-y-4">
      {round.total > 0 && <Score {...round} />}
      <GlassCard className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => speak(word.example, 0.9)}>
            <Volume2 size={15} /> Escuchar frase
          </Button>
          <Button variant="ghost" onClick={() => speak(word.example, 0.65)}>
            Más lento
          </Button>
          <span className="text-xs text-ink-muted">Escribe exactamente lo que escuchas.</span>
        </div>
        <form onSubmit={check} className="flex gap-2">
          <TextInput
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Escribe la frase en inglés"
            disabled={checked !== null}
            autoFocus
            className="flex-1"
          />
          {checked === null ? (
            <Button type="submit" disabled={!text.trim()}>
              Revisar
            </Button>
          ) : (
            <Button type="button" onClick={next}>
              Siguiente
            </Button>
          )}
        </form>
        {checked !== null && (
          <div className="space-y-1 text-sm">
            <p className={checked >= 0.8 ? "text-emerald-300" : "text-amber-200"}>
              {Math.round(checked * 100)}% de las palabras bien
            </p>
            <p className="flex flex-wrap gap-x-1">
              {diffWords(text, word.example).map((d, i) => (
                <span key={i} className={d.ok ? "text-ink" : "text-rose-300 underline decoration-dotted"}>
                  {d.word}
                </span>
              ))}
            </p>
            <p className="text-ink-muted">{word.exampleEs}</p>
          </div>
        )}
      </GlassCard>
    </div>
  );
}

/* ---------------- Completar ---------------- */

export function GapFill({ store }: { store: EnglishStore }) {
  const questions = useMemo(() => VOCABULARY.map(makeGap).filter((q): q is GapQuestion => q !== null), []);
  const [question, setQuestion] = useState(() => questions[Math.floor(Math.random() * questions.length)]);
  const [text, setText] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const [hint, setHint] = useState(false);
  const [round, setRound] = useState({ ok: 0, total: 0 });

  const check = (e: FormEvent) => {
    e.preventDefault();
    if (result !== null || !text.trim()) return;
    const correct = sameAnswer(text, question.answer);
    setResult(correct);
    setRound((r) => ({ ok: r.ok + (correct ? 1 : 0), total: r.total + 1 }));
    if (correct) store.track("gap");
    speak(question.word.example);
  };

  const next = () => {
    const pool = questions.filter((q) => q.word.id !== question.word.id);
    setQuestion(pool[Math.floor(Math.random() * pool.length)]);
    setText("");
    setResult(null);
    setHint(false);
  };

  return (
    <div className="space-y-4">
      {round.total > 0 && <Score {...round} />}
      <GlassCard className="space-y-4">
        <p className="text-lg">
          {question.before}
          <span className="mx-1 inline-block min-w-20 border-b border-accent px-1 text-center text-accent">
            {result === null ? "?" : question.answer}
          </span>
          {question.after}
        </p>
        <p className="text-sm text-ink-muted">{question.word.exampleEs}</p>
        <form onSubmit={check} className="flex flex-wrap gap-2">
          <TextInput
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Palabra que falta"
            disabled={result !== null}
            autoFocus
            className="flex-1"
          />
          {result === null ? (
            <>
              <Button type="button" variant="ghost" onClick={() => setHint(true)}>
                Pista
              </Button>
              <Button type="submit" disabled={!text.trim()}>
                Revisar
              </Button>
            </>
          ) : (
            <Button type="button" onClick={next}>
              Siguiente
            </Button>
          )}
        </form>
        {hint && result === null && (
          <p className="text-xs text-ink-muted">
            En español: {question.word.es}. Empieza por "{question.answer[0]}".
          </p>
        )}
        {result !== null && (
          <p className={`text-sm ${result ? "text-emerald-300" : "text-rose-300"}`}>
            {result ? "¡Bien!" : `Era "${question.answer}".`}
          </p>
        )}
      </GlassCard>
    </div>
  );
}
