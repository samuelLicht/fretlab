import { ExternalLink, Music2, Pencil, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { GlassCard } from "../../components/ui/GlassCard";
import { confirmAction } from "../../lib/confirm";
import { deleteTabFile } from "../../lib/files";
import { openExternal } from "../../lib/links";
import { presetsRepo, songsRepo, tabsRepo } from "../../lib/repository";
import { matchesQuery, useSearch } from "../../lib/search";
import type { Song, SongInput } from "../../lib/types";
import { useCollection } from "../../lib/useCollection";
import { SongForm } from "./SongForm";

export function LibraryPage() {
  const songs = useCollection(songsRepo);
  const tabs = useCollection(tabsRepo);
  const presets = useCollection(presetsRepo);
  const { query } = useSearch();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Song | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const visible = useMemo(
    () => songs.items.filter((s) => matchesQuery(query, s.title, s.artist, s.tuning, s.notes)),
    [songs.items, query],
  );

  const openForm = (song: Song | null) => {
    setEditing(song);
    setFormOpen(true);
  };

  const save = async (input: SongInput) => {
    if (editing) await songsRepo.update(editing.id, input);
    else await songsRepo.create(input);
    await songs.reload();
  };

  const removeSong = async (song: Song) => {
    if (!(await confirmAction(`¿Borrar "${song.title}" y sus tabs? Los presets se conservan.`))) return;
    // SQLite no aplica las llaves foráneas por defecto, así que limpiamos a mano.
    for (const tab of tabs.items.filter((t) => t.songId === song.id)) {
      if (tab.filePath) await deleteTabFile(tab.filePath);
      await tabsRepo.remove(tab.id);
    }
    for (const preset of presets.items.filter((p) => p.songId === song.id)) {
      await presetsRepo.update(preset.id, { ...preset, songId: null });
    }
    await songsRepo.remove(song.id);
    await Promise.all([songs.reload(), tabs.reload(), presets.reload()]);
  };

  return (
    <>
      <PageHeader
        title="Biblioteca"
        description="Tus canciones con sus tablaturas, enlaces y presets del ampli."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} /> Nueva canción
          </Button>
        }
      />

      {songs.error && <p className="mb-4 text-sm text-red-300">No se pudo leer la biblioteca: {songs.error}</p>}

      {!songs.loading && visible.length === 0 && (
        <GlassCard className="py-14 text-center text-sm text-ink-soft">
          {songs.items.length === 0
            ? "Todavía no tienes canciones. Agrega la primera para guardar su tab y su preset."
            : "Ninguna canción coincide con la búsqueda."}
        </GlassCard>
      )}

      <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
        {visible.map((song) => {
          const songTabs = tabs.items.filter((t) => t.songId === song.id);
          const songPresets = presets.items.filter((p) => p.songId === song.id);
          return (
            <GlassCard key={song.id} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold">{song.title}</h3>
                  <p className="truncate text-xs text-ink-soft">{song.artist || "Artista sin definir"}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <IconButton label="Editar" onClick={() => openForm(song)}>
                    <Pencil size={14} />
                  </IconButton>
                  <IconButton label="Borrar" onClick={() => removeSong(song)}>
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              </div>
              <p className="text-xs text-ink-muted">
                {song.tuning}
                {song.bpm ? ` · ${song.bpm} BPM` : ""}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="ghost"
                  className="glass-card !py-1.5 text-xs"
                  onClick={() => navigate(`/tabs?song=${song.id}`)}
                >
                  <Music2 size={14} /> {songTabs.length} {songTabs.length === 1 ? "tab" : "tabs"}
                </Button>
                <Button
                  variant="ghost"
                  className="glass-card !py-1.5 text-xs"
                  onClick={() => navigate(`/ampli?song=${song.id}`)}
                >
                  <SlidersHorizontal size={14} /> {songPresets.length}{" "}
                  {songPresets.length === 1 ? "preset" : "presets"}
                </Button>
                {song.sourceUrl && (
                  <Button
                    variant="ghost"
                    className="glass-card !py-1.5 text-xs"
                    onClick={() => openExternal(song.sourceUrl!)}
                  >
                    <ExternalLink size={14} /> Enlace
                  </Button>
                )}
              </div>
            </GlassCard>
          );
        })}
      </div>

      <SongForm open={formOpen} song={editing} onClose={() => setFormOpen(false)} onSave={save} />
    </>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      title={label}
      aria-label={label}
      onClick={onClick}
      className="grid h-7 w-7 place-items-center rounded-lg text-ink-muted hover:bg-white/8 hover:text-ink"
    >
      {children}
    </button>
  );
}
