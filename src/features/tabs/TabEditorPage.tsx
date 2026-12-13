import { ArrowLeft, BookOpen, Download, Save } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { Select, TextInput } from "../../components/ui/Field";
import { GlassCard } from "../../components/ui/GlassCard";
import { confirmAction, notify } from "../../lib/confirm";
import { saveTextAs } from "../../lib/files";
import { songsRepo, tabsRepo } from "../../lib/repository";
import { useCollection } from "../../lib/useCollection";
import { CHEATSHEET, insertAt, NEW_TAB_TEMPLATE, SNIPPETS, texTitle } from "./alphatex";
import { PlayerControls, ScoreSheet } from "./PlayerControls";
import { useAlphaTab } from "./useAlphaTab";

/** Plantilla que llega desde otra pantalla (p. ej. "copiar lección a mis tabs"). */
export const EDITOR_DRAFT_KEY = "fretlab:editor-draft";

export function TabEditorPage() {
  const { id } = useParams();
  const tabId = id ? Number(id) : null;
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const songs = useCollection(songsRepo);
  const player = useAlphaTab();
  const textRef = useRef<HTMLTextAreaElement>(null);

  const [name, setName] = useState("");
  const [songId, setSongId] = useState<number | null>(params.get("song") ? Number(params.get("song")) : null);
  const [tex, setTex] = useState("");
  const [savedId, setSavedId] = useState<number | null>(tabId);
  const [dirty, setDirty] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  // Se lee una sola vez; el efecto de abajo la borra después de usarla.
  const [draft] = useState(() => sessionStorage.getItem(EDITOR_DRAFT_KEY));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (tabId !== null) {
        const tab = (await tabsRepo.list()).find((t) => t.id === tabId);
        if (cancelled) return;
        if (!tab || tab.format !== "alphatex") {
          await notify("No encontré esa tab escrita.", "error");
          navigate("/tabs");
          return;
        }
        setName(tab.name);
        setSongId(tab.songId);
        setTex(tab.content ?? "");
      } else {
        sessionStorage.removeItem(EDITOR_DRAFT_KEY);
        const initial = draft ?? NEW_TAB_TEMPLATE;
        setTex(initial);
        setName(texTitle(initial) ?? "");
        if (draft) setDirty(true);
      }
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [tabId, navigate, draft]);

  // Vista previa con un pequeño retraso para no redibujar en cada tecla.
  useEffect(() => {
    if (!loaded) return;
    const timer = window.setTimeout(() => player.load(tex), 450);
    return () => window.clearTimeout(timer);
    // player.load cambia en cada render; basta con reaccionar al texto.
  }, [tex, loaded]);

  const changeTex = (value: string) => {
    setTex(value);
    setDirty(true);
  };

  const insert = (snippet: string) => {
    const area = textRef.current;
    if (!area) return;
    const { text, cursor } = insertAt(tex, area.selectionStart, area.selectionEnd, snippet);
    changeTex(text);
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(cursor, cursor);
    });
  };

  const save = useCallback(async () => {
    const finalName = name.trim() || texTitle(tex) || "Tab sin nombre";
    const input = { songId, name: finalName, format: "alphatex" as const, filePath: null, content: tex };
    if (savedId === null) {
      const created = await tabsRepo.create(input);
      setSavedId(created.id);
      navigate(`/tabs/editor/${created.id}`, { replace: true });
    } else {
      await tabsRepo.update(savedId, input);
    }
    setName(finalName);
    setDirty(false);
  }, [name, tex, songId, savedId, navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  const back = async () => {
    if (dirty && !(await confirmAction("Tienes cambios sin guardar. ¿Salir de todos modos?"))) return;
    navigate("/tabs");
  };

  const exportText = async () => {
    const base = (name.trim() || texTitle(tex) || "tab").replace(/[^\w\- ]+/g, "").trim() || "tab";
    await saveTextAs(`${base}.atex`, tex, { name: "Tab alphaTex", extensions: ["atex", "txt"] });
  };

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title={savedId === null ? "Nueva tab" : "Editar tab"}
        description="Escribe la tab en texto y escúchala al instante. Ctrl+S guarda."
        actions={
          <>
            <Button variant="ghost" onClick={back}>
              <ArrowLeft size={16} /> Volver
            </Button>
            <Button variant="ghost" className="glass-card" onClick={exportText}>
              <Download size={16} /> Exportar
            </Button>
            <Button onClick={save}>
              <Save size={16} /> {dirty ? "Guardar" : "Guardado"}
            </Button>
          </>
        }
      />

      <div className="flex min-h-0 flex-1 gap-4">
        <section className="flex w-[42%] min-w-80 flex-col gap-3">
          <GlassCard className="grid grid-cols-2 gap-2 !p-3">
            <TextInput
              placeholder="Nombre de la tab"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setDirty(true);
              }}
            />
            <Select
              value={songId ?? ""}
              onChange={(e) => {
                setSongId(e.target.value ? Number(e.target.value) : null);
                setDirty(true);
              }}
            >
              <option value="">Sin canción</option>
              {songs.items.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.artist ? `${s.title} · ${s.artist}` : s.title}
                </option>
              ))}
            </Select>
          </GlassCard>

          <div className="flex flex-wrap gap-1.5">
            {SNIPPETS.map((s) => (
              <button
                key={s.label}
                title={s.hint}
                onClick={() => insert(s.text)}
                className="rounded-lg bg-white/6 px-2.5 py-1 text-xs text-ink-soft transition-colors hover:bg-white/12 hover:text-ink"
              >
                {s.label}
              </button>
            ))}
            <button
              onClick={() => setShowHelp((v) => !v)}
              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-accent hover:bg-white/8"
            >
              <BookOpen size={13} /> {showHelp ? "Ocultar guía" : "Guía rápida"}
            </button>
          </div>

          {showHelp && (
            <GlassCard className="grid gap-1.5 !p-3 text-xs">
              {CHEATSHEET.map((row) => (
                <div key={row.syntax} className="grid grid-cols-[9rem_1fr] gap-2">
                  <code className="text-accent">{row.syntax}</code>
                  <span className="text-ink-soft">{row.meaning}</span>
                </div>
              ))}
            </GlassCard>
          )}

          <textarea
            ref={textRef}
            value={tex}
            spellCheck={false}
            onChange={(e) => changeTex(e.target.value)}
            className="glass-input min-h-0 flex-1 resize-none font-mono text-[13px] leading-relaxed"
          />
        </section>

        <section className="flex min-w-0 flex-1 flex-col gap-3">
          <PlayerControls player={player} empty={!tex.trim()} />
          {player.info.error && (
            <p className="text-sm text-red-300">Hay un error en el texto: {player.info.error}</p>
          )}
          <ScoreSheet player={player} placeholder={!tex.trim() ? "Escribe notas a la izquierda para verlas aquí." : undefined} />
        </section>
      </div>
    </div>
  );
}
