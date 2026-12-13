export type TabFormat = "gp" | "musicxml" | "alphatex";

export interface Song {
  id: number;
  title: string;
  artist: string;
  tuning: string;
  bpm: number | null;
  sourceUrl: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type SongInput = Omit<Song, "id" | "createdAt" | "updatedAt">;

export interface TabFile {
  id: number;
  songId: number | null;
  name: string;
  format: TabFormat;
  /** Ruta relativa dentro de la carpeta de datos de la app (p. ej. tabs/3.gp). */
  filePath: string | null;
  /** Contenido de texto para tabs alphaTex. */
  content: string | null;
  createdAt: string;
}

export type TabFileInput = Omit<TabFile, "id" | "createdAt">;

export interface AmpPresetRecord {
  id: number;
  songId: number | null;
  name: string;
  ampModel: string;
  /** JSON con los valores de las perillas (ver features/amp/champion2.ts). */
  settings: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type AmpPresetInput = Omit<AmpPresetRecord, "id" | "createdAt" | "updatedAt">;

export interface PracticeBlockLog {
  name: string;
  plannedSec: number;
  doneSec: number;
}

export interface PracticeSession {
  id: number;
  /** Fecha y hora local de inicio en ISO 8601. */
  startedAt: string;
  durationSec: number;
  /** JSON con la lista de bloques (PracticeBlockLog[]). */
  blocks: string;
  notes: string;
  createdAt: string;
}

export type PracticeSessionInput = Omit<PracticeSession, "id" | "createdAt">;

export type LessonStatus = "learning" | "mastered";

export interface LessonProgress {
  id: number;
  lessonId: string;
  status: LessonStatus;
  bestBpm: number | null;
  createdAt: string;
  updatedAt: string;
}

export type LessonProgressInput = Omit<LessonProgress, "id" | "createdAt" | "updatedAt">;
