import { getDb } from "./db";
import { inTauri } from "./platform";
import type {
  AmpPresetInput,
  AmpPresetRecord,
  LessonProgress,
  LessonProgressInput,
  PracticeSession,
  PracticeSessionInput,
  Song,
  SongInput,
  TabFile,
  TabFileInput,
} from "./types";

export interface Repository<T, I> {
  list(): Promise<T[]>;
  create(input: I): Promise<T>;
  update(id: number, input: I): Promise<void>;
  remove(id: number): Promise<void>;
}

/* ---------- SQLite (dentro de Tauri) ---------- */

type Row = Record<string, unknown>;

interface SqlMapping<T, I> {
  table: string;
  columns: Record<keyof I & string, string>;
  fromRow(row: Row): T;
  touchesUpdatedAt: boolean;
}

function sqlRepository<T, I extends object>(map: SqlMapping<T, I>): Repository<T, I> {
  const keys = Object.keys(map.columns) as (keyof I & string)[];
  const cols = keys.map((k) => map.columns[k]);

  return {
    async list() {
      const db = await getDb();
      const rows = await db.select<Row[]>(`SELECT * FROM ${map.table} ORDER BY id DESC`);
      return rows.map(map.fromRow);
    },
    async create(input) {
      const db = await getDb();
      const placeholders = cols.map((_, i) => `$${i + 1}`).join(", ");
      const result = await db.execute(
        `INSERT INTO ${map.table} (${cols.join(", ")}) VALUES (${placeholders})`,
        keys.map((k) => input[k]),
      );
      const rows = await db.select<Row[]>(`SELECT * FROM ${map.table} WHERE id = $1`, [
        result.lastInsertId,
      ]);
      return map.fromRow(rows[0]);
    },
    async update(id, input) {
      const db = await getDb();
      const sets = cols.map((c, i) => `${c} = $${i + 1}`);
      if (map.touchesUpdatedAt) sets.push("updated_at = datetime('now')");
      await db.execute(
        `UPDATE ${map.table} SET ${sets.join(", ")} WHERE id = $${cols.length + 1}`,
        [...keys.map((k) => input[k]), id],
      );
    },
    async remove(id) {
      const db = await getDb();
      await db.execute(`DELETE FROM ${map.table} WHERE id = $1`, [id]);
    },
  };
}

/* ---------- localStorage (navegador, para desarrollo) ---------- */

interface Stamped {
  id: number;
  createdAt: string;
}

function localRepository<T extends Stamped, I extends object>(key: string): Repository<T, I> {
  const storageKey = `fretlab:${key}`;
  const read = (): T[] => JSON.parse(localStorage.getItem(storageKey) ?? "[]") as T[];
  const write = (items: T[]) => localStorage.setItem(storageKey, JSON.stringify(items));

  return {
    async list() {
      return read().sort((a, b) => b.id - a.id);
    },
    async create(input) {
      const items = read();
      const now = new Date().toISOString();
      const item = {
        ...input,
        id: items.reduce((max, i) => Math.max(max, i.id), 0) + 1,
        createdAt: now,
        updatedAt: now,
      } as unknown as T;
      write([...items, item]);
      return item;
    },
    async update(id, input) {
      const now = new Date().toISOString();
      write(read().map((i) => (i.id === id ? { ...i, ...input, updatedAt: now } : i)));
    },
    async remove(id) {
      write(read().filter((i) => i.id !== id));
    },
  };
}

/* ---------- Repositorios ---------- */

const str = (v: unknown) => (v == null ? "" : String(v));
const strOrNull = (v: unknown) => (v == null ? null : String(v));
const numOrNull = (v: unknown) => (v == null ? null : Number(v));

export const songsRepo: Repository<Song, SongInput> = inTauri()
  ? sqlRepository<Song, SongInput>({
      table: "songs",
      touchesUpdatedAt: true,
      columns: {
        title: "title",
        artist: "artist",
        tuning: "tuning",
        bpm: "bpm",
        sourceUrl: "source_url",
        notes: "notes",
      },
      fromRow: (r) => ({
        id: Number(r.id),
        title: str(r.title),
        artist: str(r.artist),
        tuning: str(r.tuning),
        bpm: numOrNull(r.bpm),
        sourceUrl: strOrNull(r.source_url),
        notes: str(r.notes),
        createdAt: str(r.created_at),
        updatedAt: str(r.updated_at),
      }),
    })
  : localRepository<Song, SongInput>("songs");

export const tabsRepo: Repository<TabFile, TabFileInput> = inTauri()
  ? sqlRepository<TabFile, TabFileInput>({
      table: "tabs",
      touchesUpdatedAt: false,
      columns: {
        songId: "song_id",
        name: "name",
        format: "format",
        filePath: "file_path",
        content: "content",
      },
      fromRow: (r) => ({
        id: Number(r.id),
        songId: numOrNull(r.song_id),
        name: str(r.name),
        format: str(r.format) as TabFile["format"],
        filePath: strOrNull(r.file_path),
        content: strOrNull(r.content),
        createdAt: str(r.created_at),
      }),
    })
  : localRepository<TabFile, TabFileInput>("tabs");

export const presetsRepo: Repository<AmpPresetRecord, AmpPresetInput> = inTauri()
  ? sqlRepository<AmpPresetRecord, AmpPresetInput>({
      table: "amp_presets",
      touchesUpdatedAt: true,
      columns: {
        songId: "song_id",
        name: "name",
        ampModel: "amp_model",
        settings: "settings",
        notes: "notes",
      },
      fromRow: (r) => ({
        id: Number(r.id),
        songId: numOrNull(r.song_id),
        name: str(r.name),
        ampModel: str(r.amp_model),
        settings: str(r.settings),
        notes: str(r.notes),
        createdAt: str(r.created_at),
        updatedAt: str(r.updated_at),
      }),
    })
  : localRepository<AmpPresetRecord, AmpPresetInput>("presets");

export const sessionsRepo: Repository<PracticeSession, PracticeSessionInput> = inTauri()
  ? sqlRepository<PracticeSession, PracticeSessionInput>({
      table: "practice_sessions",
      touchesUpdatedAt: false,
      columns: {
        startedAt: "started_at",
        durationSec: "duration_sec",
        blocks: "blocks",
        notes: "notes",
      },
      fromRow: (r) => ({
        id: Number(r.id),
        startedAt: str(r.started_at),
        durationSec: Number(r.duration_sec ?? 0),
        blocks: str(r.blocks) || "[]",
        notes: str(r.notes),
        createdAt: str(r.started_at),
      }),
    })
  : localRepository<PracticeSession, PracticeSessionInput>("sessions");

export const lessonProgressRepo: Repository<LessonProgress, LessonProgressInput> = inTauri()
  ? sqlRepository<LessonProgress, LessonProgressInput>({
      table: "lesson_progress",
      touchesUpdatedAt: true,
      columns: {
        lessonId: "lesson_id",
        status: "status",
        bestBpm: "best_bpm",
      },
      fromRow: (r) => ({
        id: Number(r.id),
        lessonId: str(r.lesson_id),
        status: str(r.status) === "mastered" ? "mastered" : "learning",
        bestBpm: numOrNull(r.best_bpm),
        createdAt: str(r.created_at),
        updatedAt: str(r.updated_at),
      }),
    })
  : localRepository<LessonProgress, LessonProgressInput>("lesson-progress");
