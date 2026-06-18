'use strict';

const path = require('path');
// Node's built-in SQLite (Node 22.5+). No native build step required.
const { DatabaseSync } = require('node:sqlite');

// The database file lives next to the source by default. Override with DB_PATH.
const dbFile = process.env.DB_PATH || path.join(__dirname, 'data.db');
const db = new DatabaseSync(dbFile);

// WAL improves concurrency/durability for a small self-hosted service.
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS links (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    code        TEXT    NOT NULL UNIQUE,
    target_url  TEXT    NOT NULL,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS clicks (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    link_id     INTEGER NOT NULL,
    clicked_at  TEXT    NOT NULL DEFAULT (datetime('now')),
    referrer    TEXT,
    browser     TEXT,
    os          TEXT,
    device      TEXT,
    FOREIGN KEY (link_id) REFERENCES links(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_clicks_link_id ON clicks(link_id);
  CREATE INDEX IF NOT EXISTS idx_links_code     ON links(code);
`);

module.exports = db;
