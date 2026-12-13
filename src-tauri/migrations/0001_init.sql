-- Esquema inicial de Fretlab

CREATE TABLE IF NOT EXISTS songs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    artist      TEXT    NOT NULL DEFAULT '',
    tuning      TEXT    NOT NULL DEFAULT 'E Standard',
    bpm         INTEGER,
    source_url  TEXT,
    notes       TEXT    NOT NULL DEFAULT '',
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tabs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    song_id     INTEGER REFERENCES songs(id) ON DELETE CASCADE,
    name        TEXT    NOT NULL,
    format      TEXT    NOT NULL CHECK (format IN ('gp', 'musicxml', 'alphatex')),
    file_path   TEXT,
    content     TEXT,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS amp_presets (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    song_id     INTEGER REFERENCES songs(id) ON DELETE SET NULL,
    name        TEXT    NOT NULL,
    amp_model   TEXT    NOT NULL DEFAULT 'Fender Champion II 25',
    settings    TEXT    NOT NULL,
    notes       TEXT    NOT NULL DEFAULT '',
    created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS practice_sessions (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at   TEXT    NOT NULL,
    duration_sec INTEGER NOT NULL DEFAULT 0,
    blocks       TEXT    NOT NULL DEFAULT '[]',
    notes        TEXT    NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_tabs_song ON tabs(song_id);
CREATE INDEX IF NOT EXISTS idx_presets_song ON amp_presets(song_id);
CREATE INDEX IF NOT EXISTS idx_sessions_started ON practice_sessions(started_at);
