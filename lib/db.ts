import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import { v4 as uuidv4 } from 'uuid';

let db: Database | null = null;

export async function getDb() {
  if (!db) {
    db = await open({
      filename: './island_habits.db',
      driver: sqlite3.Database,
    });

    await db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT UNIQUE,
        password_hash TEXT,
        timezone TEXT,
        created_at TEXT
      );

      CREATE TABLE IF NOT EXISTS challenges (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        title TEXT,
        description TEXT,
        start_date TEXT,
        status TEXT DEFAULT 'active', -- active, completed, failed
        current_day_index INTEGER DEFAULT 0,
        created_at TEXT,
        FOREIGN KEY(user_id) REFERENCES users(id)
      );

      CREATE TABLE IF NOT EXISTS days (
        id TEXT PRIMARY KEY,
        challenge_id TEXT,
        day_number INTEGER,
        status TEXT DEFAULT 'pending', -- pending, completed, missed, compensated
        date TEXT, -- The target date for this day
        note TEXT,
        proof_url TEXT,
        completed_at TEXT,
        FOREIGN KEY(challenge_id) REFERENCES challenges(id)
      );
    `);
  }
  return db;
}

export const generateId = () => uuidv4();
