import { useCallback, useEffect, useRef, useState } from "react";
import { kvGet, kvSet } from "../../lib/kv";
import { dayKey } from "../practice/stats";
import { addMissionProgress, EMPTY_PROGRESS, type EnglishProgress, type MissionKind } from "./missions";
import { review, type Deck } from "./srs";

const DECK_KEY = "english-deck";
const PROGRESS_KEY = "english-progress";

/** Estado del módulo de inglés: tarjetas, XP y misiones, guardado localmente. */
export function useEnglishStore() {
  const [deck, setDeck] = useState<Deck>({});
  const [progress, setProgress] = useState<EnglishProgress>(EMPTY_PROGRESS);
  const [loading, setLoading] = useState(true);
  const deckRef = useRef(deck);
  const progressRef = useRef(progress);
  const today = dayKey(new Date());

  useEffect(() => {
    let alive = true;
    void Promise.all([kvGet<Deck>(DECK_KEY, {}), kvGet<EnglishProgress>(PROGRESS_KEY, EMPTY_PROGRESS)]).then(([d, p]) => {
      if (!alive) return;
      deckRef.current = d;
      progressRef.current = { ...EMPTY_PROGRESS, ...p };
      setDeck(d);
      setProgress(progressRef.current);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const saveProgress = useCallback((next: EnglishProgress) => {
    progressRef.current = next;
    setProgress(next);
    void kvSet(PROGRESS_KEY, next);
  }, []);

  const track = useCallback(
    (kind: MissionKind, amount = 1) => saveProgress(addMissionProgress(progressRef.current, dayKey(new Date()), kind, amount)),
    [saveProgress],
  );

  const reviewCard = useCallback(
    (id: string, correct: boolean) => {
      const next = { ...deckRef.current, [id]: review(deckRef.current[id], correct, dayKey(new Date())) };
      deckRef.current = next;
      setDeck(next);
      void kvSet(DECK_KEY, next);
      track("flashcards");
    },
    [track],
  );

  const finishDialogue = useCallback(
    (id: string, score: number) => {
      const current = progressRef.current;
      const best = Math.max(score, current.dialoguesDone[id] ?? 0);
      saveProgress(addMissionProgress({ ...current, dialoguesDone: { ...current.dialoguesDone, [id]: best } }, dayKey(new Date()), "dialogue"));
    },
    [saveProgress],
  );

  return { deck, progress, loading, today, track, reviewCard, finishDialogue, saveProgress };
}

export type EnglishStore = ReturnType<typeof useEnglishStore>;
