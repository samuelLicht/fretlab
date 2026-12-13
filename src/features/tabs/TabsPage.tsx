import { FileUp, Pause, Play, Repeat, Square, Timer, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { Labeled, Select, TextInput } from "../../components/ui/Field";
import { GlassCard } from "../../components/ui/GlassCard";
import { Modal } from "../../components/ui/Modal";
import { confirmAction, notify } from "../../lib/confirm";
import { deleteTabFile, loadTabFile, pickFile, storeTabFile, type PickedFile } from "../../lib/files";
import { songsRepo, tabsRepo } from "../../lib/repository";
import { matchesQuery, useSearch } from "../../lib/search";
import type { TabFile } from "../../lib/types";
import { useCollection } from "../../lib/useCollection";
import { formatFromExtension, formatTime, stripExtension, TAB_FILTER } from "./formats";
import { useAlphaTab } from "./useAlphaTab";

const SPEEDS = [0.5, 0.6, 0.75, 0.9, 1, 1.25];

export function TabsPage() {
  const tabs = useCollection(tabsRepo);
  const songs = useCollection(songsRepo);
  const { query } = useSearch();
  const [params, setParams] = useSearchParams();
  const songFilter = params.get("song") ? Number(params.get("song")) : null;

  const player = useAlphaTab();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const [metronome, setMetronome] = useState(false);
  const [countIn, setCountIn] = useState(true);
  const [looping, setLooping] = useState(false);
  const [pending, setPending] = useState<PickedFile | null>(null);

  const songName = (id: number | null) => songs.items.find((s) => s.id === id)?.title ?? "";
  const visible = useMemo(
    () =>
      tabs.items.filter(
        (t) => (songFilter === null || t.songId === songFilter) && matchesQuery(query, t.name, songName(t.songId)),
      ),
    [tabs.items, songs.items, songFilter, query],
  );

  useEffect(() => {
    const api = player.api.current;
    if (!api) return;
    api.playbackSpeed = speed;
    api.metronomeVolume = metronome ? 1 : 0;
    api.countInVolume = countIn ? 1 : 0;
    api.isLooping = looping;
  }, [player.api, speed, metronome, countIn, looping, player.info.ready]);

  const open = async (tab: TabFile) => {
    setActiveId(tab.id);
    if (tab.format === "alphatex" && tab.content) {
      player.load(tab.content);
      return;
    }
    const bytes = tab.filePath ? await loadTabFile(tab.filePath) : null;
    if (!bytes) {
      await notify("No encontré el archivo de esta tab. Puede que se haya borrado de la carpeta de datos.", "error");
      return;
    }
    player.load(bytes);
  };

  const startImport = async () => {
    const file = await pickFile(TAB_FILTER);
    if (!file) return;
    if (!formatFromExtension(file.extension)) {
      await notify("Ese formato no es compatible. Usa Guitar Pro (.gp, .gp3-.gp5, .gpx) o MusicXML.", "error");
      return;
    }
    setPending(file);
  };

  const finishImport = async (name: string, songId: number | null) => {
    if (!pending) return;
    const format = formatFromExtension(pending.extension)!;
    const record = await tabsRepo.create({ songId, name, format, filePath: null, content: null });
    const filePath = await storeTabFile(record.id, pending.extension, pending.bytes);
    await tabsRepo.update(record.id, { songId, name, format, filePath, content: null });
    const bytes = pending.bytes;
    setPending(null);
    await tabs.reload();
    setActiveId(record.id);
    player.load(bytes);
  };

  const removeTab = async (tab: TabFile) => {
    if (!(await confirmAction(`¿Borrar la tab "${tab.name}"?`))) return;
    if (tab.filePath) await deleteTabFile(tab.filePath);
    await tabsRepo.remove(tab.id);
    if (activeId === tab.id) setActiveId(null);
    await tabs.reload();
  };

  const { info } = player;

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Tablaturas"
        description="Abre archivos Guitar Pro o MusicXML y practícalos con reproducción MIDI."
        actions={
          <Button onClick={startImport}>
            <FileUp size={16} /> Importar archivo
          </Button>
        }
      />

      <div className="flex min-h-0 flex-1 gap-4">
        <aside className="flex w-64 shrink-0 flex-col gap-2 overflow-y-auto">
          {songFilter !== null && (
            <button
              className="glass-card px-3 py-2 text-left text-xs text-ink-soft hover:text-ink"
              onClick={() => setParams({})}
            >
              Mostrando: {songName(songFilter) || "canción"} · ver todas
            </button>
          )}
          {visible.length === 0 && !tabs.loading && (
            <p className="px-1 text-sm text-ink-muted">No hay tabs todavía. Importa un archivo para empezar.</p>
          )}
          {visible.map((tab) => (
            <div
              key={tab.id}
              className={`glass-card group flex items-center gap-2 px-3 py-2.5 ${
                tab.id === activeId ? "!bg-white/14" : "hover:bg-white/8"
              }`}
            >
              <button className="min-w-0 flex-1 text-left" onClick={() => open(tab)}>
                <div className="truncate text-sm font-medium">{tab.name}</div>
                <div className="truncate text-xs text-ink-muted">{songName(tab.songId) || "Sin canción"}</div>
              </button>
              <button
                className="hidden text-ink-muted hover:text-ink group-hover:block"
                aria-label="Borrar tab"
                onClick={() => removeTab(tab)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </aside>

        <section className="flex min-w-0 flex-1 flex-col gap-3">
          <GlassCard className="flex flex-wrap items-center gap-2 !py-2.5">
            <Button
              variant="primary"
              className="!px-3"
              disabled={!info.ready || activeId === null}
              onClick={() => player.api.current?.playPause()}
              aria-label={info.playing ? "Pausar" : "Reproducir"}
            >
              {info.playing ? <Pause size={16} /> : <Play size={16} />}
            </Button>
            <Button
              variant="ghost"
              className="!px-3"
              disabled={!info.ready || activeId === null}
              onClick={() => player.api.current?.stop()}
              aria-label="Detener"
            >
              <Square size={16} />
            </Button>
            <span className="w-24 text-xs text-ink-soft tabular-nums">
              {formatTime(info.currentMs)} / {formatTime(info.endMs)}
            </span>
            <Select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="!py-1.5 text-xs">
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {Math.round(s * 100)}%
                </option>
              ))}
            </Select>
            {info.tracks.length > 1 && (
              <Select onChange={(e) => player.selectTrack(Number(e.target.value))} className="!py-1.5 text-xs">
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
          </GlassCard>

          {info.error && <p className="text-sm text-red-300">No se pudo abrir la tab: {info.error}</p>}

          <div ref={player.viewportRef} className="relative min-h-0 flex-1 overflow-auto rounded-2xl bg-[#f4f1ec]">
            {activeId === null && (
              <div className="absolute inset-0 grid place-items-center text-sm text-neutral-500">
                Elige una tab de la lista o importa un archivo.
              </div>
            )}
            <div ref={player.containerRef} className="text-neutral-900" />
          </div>
        </section>
      </div>

      <ImportDialog
        file={pending}
        songs={songs.items.map((s) => ({ id: s.id, label: s.artist ? `${s.title} · ${s.artist}` : s.title }))}
        defaultSongId={songFilter}
        onCancel={() => setPending(null)}
        onConfirm={finishImport}
      />
    </div>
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

function ImportDialog({
  file,
  songs,
  defaultSongId,
  onCancel,
  onConfirm,
}: {
  file: PickedFile | null;
  songs: { id: number; label: string }[];
  defaultSongId: number | null;
  onCancel: () => void;
  onConfirm: (name: string, songId: number | null) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [songId, setSongId] = useState<number | null>(null);

  useEffect(() => {
    if (file) {
      setName(stripExtension(file.name));
      setSongId(defaultSongId);
    }
  }, [file, defaultSongId]);

  return (
    <Modal
      title="Guardar tablatura"
      open={file !== null}
      onClose={onCancel}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
          <Button disabled={!name.trim()} onClick={() => onConfirm(name.trim(), songId)}>
            Guardar y abrir
          </Button>
        </>
      }
    >
      <Labeled label="Nombre">
        <TextInput autoFocus value={name} onChange={(e) => setName(e.target.value)} />
      </Labeled>
      <Labeled label="Canción de tu biblioteca">
        <Select
          value={songId ?? ""}
          onChange={(e) => setSongId(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">Sin canción</option>
          {songs.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </Select>
      </Labeled>
    </Modal>
  );
}
