-- Progreso de las lecciones incluidas en la app

CREATE TABLE IF NOT EXISTS lesson_progress (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    lesson_id   TEXT    NOT NULL UNIQUE,
    status      TEXT    NOT NULL DEFAULT 'learning' CHECK (status IN ('learning', 'mastered')),
    best_bpm    INTEGER,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
