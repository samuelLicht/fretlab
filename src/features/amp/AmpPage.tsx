import { Download, FilePlus2, Save, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PageHeader } from "../../components/layout/PageHeader";
import { Button } from "../../components/ui/Button";
import { Labeled, Select, TextArea, TextInput } from "../../components/ui/Field";
import { GlassCard } from "../../components/ui/GlassCard";
import { Knob } from "../../components/ui/Knob";
import { confirmAction, notify } from "../../lib/confirm";
import { decodeText, pickFile, saveTextAs } from "../../lib/files";
import { presetsRepo, songsRepo } from "../../lib/repository";
import { matchesQuery, useSearch } from "../../lib/search";
import type { AmpPresetRecord } from "../../lib/types";
import { useCollection } from "../../lib/useCollection";
import {
  AMP_MODEL,
  buildPresetFile,
  DEFAULT_SETTINGS,
  EFFECTS,
  effectName,
  KNOBS,
  normalizeSettings,
  parsePresetFile,
  PresetFileError,
  presetFileName,
  TAP_EFFECTS,
  VOICES,
  voiceName,
  type AmpSettings,
} from "./champion2";

const PRESET_FILTER = { name: "Preset de Fretlab", extensions: ["json"] };

interface Draft {
  id: number | null;
  name: string;
  songId: number | null;
  settings: AmpSettings;
  notes: string;
}

const emptyDraft = (songId: number | null): Draft => ({
  id: null,
  name: "",
  songId,
  settings: DEFAULT_SETTINGS,
  notes: "",
});

const readSettings = (record: AmpPresetRecord): AmpSettings => {
  try {
    return normalizeSettings(JSON.parse(record.settings));
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export function AmpPage() {
  const presets = useCollection(presetsRepo);
  const songs = useCollection(songsRepo);
  const { query } = useSearch();
  const [params, setParams] = useSearchParams();
  const songFilter = params.get("song") ? Number(params.get("song")) : null;
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(songFilter));
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (draft.id === null && !dirty) setDraft(emptyDraft(songFilter));
  }, [songFilter]);

  const song = (id: number | null) => songs.items.find((s) => s.id === id) ?? null;
  const visible = useMemo(
    () =>
      presets.items.filter(
        (p) =>
          (songFilter === null || p.songId === songFilter) &&
          matchesQuery(query, p.name, p.notes, song(p.songId)?.title, song(p.songId)?.artist),
      ),
    [presets.items, songs.items, songFilter, query],
  );

  const update = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
  };
  const setKnob = (key: keyof AmpSettings, value: number | null) =>
    update({ settings: normalizeSettings({ ...draft.settings, [key]: value }) });

  const select = async (record: AmpPresetRecord) => {
    if (dirty && !(await confirmAction("Tienes cambios sin guardar. ¿Descartarlos?"))) return;
    setDraft({
      id: record.id,
      name: record.name,
      songId: record.songId,
      settings: readSettings(record),
      notes: record.notes,
    });
    setDirty(false);
  };

  const newPreset = async () => {
    if (dirty && !(await confirmAction("Tienes cambios sin guardar. ¿Descartarlos?"))) return;
    setDraft(emptyDraft(songFilter));
    setDirty(false);
  };

  const save = async () => {
    const input = {
      songId: draft.songId,
      name: draft.name.trim() || "Preset sin nombre",
      ampModel: AMP_MODEL,
      settings: JSON.stringify(draft.settings),
      notes: draft.notes,
    };
    if (draft.id === null) {
      const created = await presetsRepo.create(input);
      setDraft((d) => ({ ...d, id: created.id, name: input.name }));
    } else {
      await presetsRepo.update(draft.id, input);
    }
    setDirty(false);
    await presets.reload();
  };

  const remove = async () => {
    if (draft.id === null) return;
    if (!(await confirmAction(`¿Borrar el preset "${draft.name}"?`))) return;
    await presetsRepo.remove(draft.id);
    setDraft(emptyDraft(songFilter));
    setDirty(false);
    await presets.reload();
  };

  const exportPreset = async () => {
    const s = song(draft.songId);
    const file = buildPresetFile({
      name: draft.name,
      settings: draft.settings,
      notes: draft.notes,
      song: s ? { title: s.title, artist: s.artist } : null,
    });
    await saveTextAs(presetFileName(file.name), JSON.stringify(file, null, 2), PRESET_FILTER);
  };

  const importPreset = async () => {
    const picked = await pickFile(PRESET_FILTER);
    if (!picked) return;
    try {
      const file = parsePresetFile(decodeText(picked.bytes));
      const match = file.song
        ? songs.items.find(
            (s) =>
              s.title.toLowerCase() === file.song!.title.toLowerCase() &&
              s.artist.toLowerCase() === file.song!.artist.toLowerCase(),
          )
        : undefined;
      const created = await presetsRepo.create({
        songId: match?.id ?? null,
        name: file.name,
        ampModel: AMP_MODEL,
        settings: JSON.stringify(file.settings),
        notes: file.notes,
      });
      await presets.reload();
      await select(created);
      const songNote = file.song && !match ? ` Es de "${file.song.title}", que no está en tu biblioteca.` : "";
      await notify(`Preset "${file.name}" importado.${songNote}`);
    } catch (e) {
      await notify(e instanceof PresetFileError ? e.message : "No se pudo importar el preset.", "error");
    }
  };

  const { settings } = draft;

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Ampli"
        description="Presets del Fender Champion II 25 con sus mismas perillas."
        actions={
          <>
            <Button variant="ghost" className="glass-card" onClick={importPreset}>
              <Upload size={16} /> Importar
            </Button>
            <Button onClick={newPreset}>
              <FilePlus2 size={16} /> Nuevo preset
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
              Mostrando: {song(songFilter)?.title ?? "canción"} · ver todos
            </button>
          )}
          {visible.length === 0 && !presets.loading && (
            <p className="px-1 text-sm text-ink-muted">Sin presets todavía. Ajusta las perillas y guarda.</p>
          )}
          {visible.map((p) => {
            const s = readSettings(p);
            return (
              <button
                key={p.id}
                onClick={() => select(p)}
                className={`glass-card px-3 py-2.5 text-left ${p.id === draft.id ? "!bg-white/14" : "hover:bg-white/8"}`}
              >
                <div className="truncate text-sm font-medium">{p.name}</div>
                <div className="truncate text-xs text-ink-muted">
                  {song(p.songId)?.title ?? "Sin canción"} · {voiceName(s.voice)}
                </div>
              </button>
            );
          })}
        </aside>

        <section className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto">
          <GlassCard className="flex flex-col gap-6 bg-gradient-to-b from-white/8 to-white/3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.25em] text-ink-muted">Champion II · 25</span>
              {dirty && <span className="text-xs text-accent">Sin guardar</span>}
            </div>

            <div className="flex flex-wrap items-start justify-between gap-6">
              <Knob label="Gain" value={settings.gain} onChange={(v) => setKnob("gain", v)} />
              <Knob label="Volume" value={settings.volume} onChange={(v) => setKnob("volume", v)} />
              <Knob
                label="Voice"
                value={settings.voice}
                min={1}
                max={VOICES.length}
                step={1}
                display={`${settings.voice}`}
                onChange={(v) => setKnob("voice", v)}
              />
              {KNOBS.filter((k) => k.key === "treble" || k.key === "bass").map((k) => (
                <Knob key={k.key} label={k.label} value={settings[k.key]} onChange={(v) => setKnob(k.key, v)} />
              ))}
              <Knob label="FX Level" value={settings.fxLevel} onChange={(v) => setKnob("fxLevel", v)} />
              <Knob
                label="FX Select"
                value={settings.fxSelect}
                min={1}
                max={EFFECTS.length}
                step={1}
                display={`${settings.fxSelect}`}
                onChange={(v) => setKnob("fxSelect", v)}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Labeled label="Voz del ampli">
                <Select value={settings.voice} onChange={(e) => setKnob("voice", Number(e.target.value))}>
                  {VOICES.map((v, i) => (
                    <option key={v} value={i + 1}>
                      {i + 1}. {v}
                    </option>
                  ))}
                </Select>
              </Labeled>
              <Labeled label="Efecto">
                <Select value={settings.fxSelect} onChange={(e) => setKnob("fxSelect", Number(e.target.value))}>
                  {EFFECTS.map((fx, i) => (
                    <option key={fx} value={i + 1}>
                      {i + 1}. {fx}
                    </option>
                  ))}
                </Select>
              </Labeled>
              <Labeled label={TAP_EFFECTS.has(settings.fxSelect) ? "Tempo TAP (BPM)" : "Tempo TAP (no aplica)"}>
                <TextInput
                  type="number"
                  min={30}
                  max={300}
                  disabled={!TAP_EFFECTS.has(settings.fxSelect)}
                  value={settings.tapBpm ?? ""}
                  onChange={(e) => setKnob("tapBpm", e.target.value ? Number(e.target.value) : null)}
                />
              </Labeled>
            </div>
            <p className="text-xs text-ink-muted">
              {voiceName(settings.voice)} · {effectName(settings.fxSelect)}
            </p>
          </GlassCard>

          <GlassCard className="grid gap-3 sm:grid-cols-2">
            <Labeled label="Nombre del preset">
              <TextInput
                placeholder="Ej. Riff principal"
                value={draft.name}
                onChange={(e) => update({ name: e.target.value })}
              />
            </Labeled>
            <Labeled label="Canción">
              <Select
                value={draft.songId ?? ""}
                onChange={(e) => update({ songId: e.target.value ? Number(e.target.value) : null })}
              >
                <option value="">Sin canción</option>
                {songs.items.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.artist ? `${s.title} · ${s.artist}` : s.title}
                  </option>
                ))}
              </Select>
            </Labeled>
            <Labeled label="Notas (guitarra, pastilla, pedales…)" className="sm:col-span-2">
              <TextArea value={draft.notes} onChange={(e) => update({ notes: e.target.value })} />
            </Labeled>
            <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
              {draft.id !== null && (
                <Button variant="ghost" onClick={remove}>
                  <Trash2 size={16} /> Borrar
                </Button>
              )}
              <Button variant="ghost" className="glass-card" onClick={exportPreset}>
                <Download size={16} /> Exportar
              </Button>
              <Button onClick={save}>
                <Save size={16} /> Guardar
              </Button>
            </div>
          </GlassCard>
        </section>
      </div>
    </div>
  );
}
