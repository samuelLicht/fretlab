import { FilePen, FileUp, Pencil, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { Labeled, Select, TextInput } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { confirmAction, notify } from "../../lib/confirm";
import { deleteTabFile, loadTabFile, pickFile, storeTabFile, type PickedFile } from "../../lib/files";
import { songsRepo, tabsRepo } from "../../lib/repository";
import { matchesQuery, useSearch } from "../../lib/search";
import type { TabFile } from "../../lib/types";
import { useCollection } from "../../lib/useCollection";
import { formatFromExtension, stripExtension, TAB_FILTER } from "./formats";
import { PlayerControls, ScoreSheet } from "./PlayerControls";
import { useAlphaTab } from "./useAlphaTab";

export function TabsPage() {
  const tabs = useCollection(tabsRepo);
  const songs = useCollection(songsRepo);
  const { query } = useSearch();
  const [params, setParams] = useSearchParams();
  const songFilter = params.get("song") ? Number(params.get("song")) : null;

  const player = useAlphaTab();
  const [activeId, setActiveId] = useState<number | null>(null);
  const navigate = useNavigate();
  const [pending, setPending] = useState<PickedFile | null>(null);

  const songName = (id: number | null) => songs.items.find((s) => s.id === id)?.title ?? "";
  const visible = useMemo(
    () =>
      tabs.items.filter(
        (t) => (songFilter === null || t.songId === songFilter) && matchesQuery(query, t.name, songName(t.songId)),
      ),
    [tabs.items, songs.items, songFilter, query],
  );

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
        description="Abre Guitar Pro o MusicXML, o escribe tus propias tabs, y practícalas con MIDI."
        actions={
          <>
            <Button
              variant="ghost"
              className="glass-card"
              onClick={() => navigate(songFilter !== null ? `/tabs/editor?song=${songFilter}` : "/tabs/editor")}
            >
              <FilePen size={16} /> Escribir tab
            </Button>
            <Button onClick={startImport}>
              <FileUp size={16} /> Importar archivo
            </Button>
          </>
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
              {tab.format === "alphatex" && (
                <button
                  className="hidden text-ink-muted hover:text-ink group-hover:block"
                  aria-label="Editar tab"
                  onClick={() => navigate(`/tabs/editor/${tab.id}`)}
                >
                  <Pencil size={14} />
                </button>
              )}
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
          <PlayerControls player={player} empty={activeId === null} />
          {info.error && <p className="text-sm text-red-300">No se pudo abrir la tab: {info.error}</p>}
          <ScoreSheet
            player={player}
            placeholder={activeId === null ? "Elige una tab de la lista, importa un archivo o escribe una nueva." : undefined}
          />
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
