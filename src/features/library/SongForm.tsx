import { useEffect, useState } from "react";
import { Button } from "../../components/ui/Button";
import { Labeled, Select, TextArea, TextInput } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import type { Song, SongInput } from "../../lib/types";

export const TUNINGS = [
  "E Standard",
  "Eb Standard",
  "D Standard",
  "Drop D",
  "Drop C#",
  "Drop C",
  "Open G",
  "Open D",
];

const EMPTY: SongInput = {
  title: "",
  artist: "",
  tuning: "E Standard",
  bpm: null,
  sourceUrl: null,
  notes: "",
};

interface SongFormProps {
  open: boolean;
  song: Song | null;
  onClose: () => void;
  onSave: (input: SongInput) => Promise<void>;
}

export function SongForm({ open, song, onClose, onSave }: SongFormProps) {
  const [form, setForm] = useState<SongInput>(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setForm(song ? { ...song } : EMPTY);
  }, [open, song]);

  const set = <K extends keyof SongInput>(key: K, value: SongInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    setSaving(true);
    try {
      await onSave({ ...form, title: form.title.trim(), artist: form.artist.trim() });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={song ? "Editar canción" : "Nueva canción"}
      open={open}
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={saving || !form.title.trim()}>
            Guardar
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Labeled label="Título">
          <TextInput autoFocus value={form.title} onChange={(e) => set("title", e.target.value)} />
        </Labeled>
        <Labeled label="Artista">
          <TextInput value={form.artist} onChange={(e) => set("artist", e.target.value)} />
        </Labeled>
        <Labeled label="Afinación">
          <Select value={form.tuning} onChange={(e) => set("tuning", e.target.value)}>
            {TUNINGS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </Select>
        </Labeled>
        <Labeled label="BPM">
          <TextInput
            type="number"
            min={30}
            max={300}
            value={form.bpm ?? ""}
            onChange={(e) => set("bpm", e.target.value ? Number(e.target.value) : null)}
          />
        </Labeled>
      </div>
      <Labeled label="Enlace (Spotify, YouTube o la página de la tablatura)">
        <TextInput
          placeholder="https://"
          value={form.sourceUrl ?? ""}
          onChange={(e) => set("sourceUrl", e.target.value || null)}
        />
      </Labeled>
      <Labeled label="Notas">
        <TextArea value={form.notes} onChange={(e) => set("notes", e.target.value)} />
      </Labeled>
    </Modal>
  );
}
