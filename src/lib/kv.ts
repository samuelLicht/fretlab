import { getDb } from "./db";
import { inTauri } from "./platform";

/** Guarda valores JSON pequeños por clave: SQLite en la app, localStorage en el navegador. */
export async function kvGet<T>(key: string, fallback: T): Promise<T> {
  try {
    if (inTauri()) {
      const db = await getDb();
      const rows = await db.select<{ value: string }[]>("SELECT value FROM kv WHERE key = $1", [key]);
      return rows.length ? (JSON.parse(rows[0].value) as T) : fallback;
    }
    const raw = localStorage.getItem(`fretlab:kv:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function kvSet<T>(key: string, value: T): Promise<void> {
  const json = JSON.stringify(value);
  if (inTauri()) {
    const db = await getDb();
    await db.execute(
      "INSERT INTO kv (key, value) VALUES ($1, $2) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')",
      [key, json],
    );
    return;
  }
  localStorage.setItem(`fretlab:kv:${key}`, json);
}
