import fs from 'fs'
import path from 'path'
import { DatabaseSync } from 'node:sqlite'
import { VENUES } from './venues'

export type DB = DatabaseSync

function ensureColumn(db: DB, table: string, name: string, definition: string) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>
  if (columns.some((column) => column.name === name)) return
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`)
}

export function openDatabase(dbPath: string): DB {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true })
  const db = new DatabaseSync(dbPath)
  db.exec('PRAGMA foreign_keys = ON')
  db.exec('PRAGMA journal_mode = WAL')
  migrate(db)
  return db
}

function migrate(db: DB) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      age INTEGER NOT NULL,
      gender TEXT NOT NULL,
      bio TEXT NOT NULL,
      interested_in TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS photos (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      filename TEXT NOT NULL,
      position INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS venues (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      district TEXT NOT NULL,
      address TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      blurb TEXT NOT NULL,
      ejemplo INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS checkins (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      venue_id TEXT NOT NULL REFERENCES venues(id),
      verified INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS swipes (
      id TEXT PRIMARY KEY,
      from_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      to_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action TEXT NOT NULL,
      venue_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (from_user_id, to_user_id)
    );

    CREATE TABLE IF NOT EXISTS matches (
      id TEXT PRIMARY KEY,
      user_lo TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user_hi TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      venue_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (user_lo, user_hi)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      match_id TEXT NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
      sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS blocks (
      id TEXT PRIMARY KEY,
      blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      UNIQUE (blocker_id, blocked_id)
    );

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reported_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_checkins_user ON checkins(user_id, expires_at);
    CREATE INDEX IF NOT EXISTS idx_checkins_venue ON checkins(venue_id, expires_at);
    CREATE INDEX IF NOT EXISTS idx_messages_match ON messages(match_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_photos_user ON photos(user_id, position);
  `)

  ensureColumn(db, 'users', 'birth_date', 'TEXT')
  ensureColumn(db, 'users', 'zodiac', 'TEXT')
  ensureColumn(db, 'users', 'zodiac_priority', 'INTEGER NOT NULL DEFAULT 0')
  ensureColumn(db, 'users', 'zodiac_elements', "TEXT NOT NULL DEFAULT '[]'")
  ensureColumn(db, 'users', 'zodiac_signs', "TEXT NOT NULL DEFAULT '[]'")
  ensureColumn(db, 'users', 'orientation', 'TEXT')

  const upsert = db.prepare(`
    INSERT INTO venues (id, name, district, address, lat, lng, blurb, ejemplo, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      district = excluded.district,
      address = excluded.address,
      lat = excluded.lat,
      lng = excluded.lng,
      blurb = excluded.blurb,
      ejemplo = 1,
      sort_order = excluded.sort_order
  `)
  VENUES.forEach((venue, index) => {
    upsert.run(venue.id, venue.name, venue.district, venue.address, venue.lat, venue.lng, venue.blurb, index)
  })
}
