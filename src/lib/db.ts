import Database from "@tauri-apps/plugin-sql";

let instance: Promise<Database> | null = null;

/** Conexión única a la base SQLite local (las migraciones corren en Rust). */
export function getDb(): Promise<Database> {
  instance ??= Database.load("sqlite:fretlab.db");
  return instance;
}
