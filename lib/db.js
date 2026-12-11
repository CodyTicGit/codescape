import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'runescript.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS saves (
    username TEXT PRIMARY KEY,
    state_json TEXT NOT NULL,
    code TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS leaderboard (
    username TEXT PRIMARY KEY,
    total_level INTEGER NOT NULL DEFAULT 6,
    gp INTEGER NOT NULL DEFAULT 0,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

export function getPlayerSave(username) {
  const row = db
    .prepare('SELECT username, state_json, code, updated_at FROM saves WHERE username = ?')
    .get(username);
  if (!row) return null;
  return {
    username: row.username,
    state: JSON.parse(row.state_json),
    code: row.code,
    updatedAt: row.updated_at,
  };
}

export function upsertPlayerSave({ username, state, code, totalLevel, gp }) {
  const saveStmt = db.prepare(`
    INSERT INTO saves (username, state_json, code, updated_at)
    VALUES (@username, @state_json, @code, CURRENT_TIMESTAMP)
    ON CONFLICT(username) DO UPDATE SET
      state_json = excluded.state_json,
      code = excluded.code,
      updated_at = CURRENT_TIMESTAMP
  `);

  const lbStmt = db.prepare(`
    INSERT INTO leaderboard (username, total_level, gp, updated_at)
    VALUES (@username, @total_level, @gp, CURRENT_TIMESTAMP)
    ON CONFLICT(username) DO UPDATE SET
      total_level = MAX(leaderboard.total_level, excluded.total_level),
      gp = MAX(leaderboard.gp, excluded.gp),
      updated_at = CURRENT_TIMESTAMP
  `);

  const tx = db.transaction(() => {
    saveStmt.run({
      username,
      state_json: JSON.stringify(state),
      code,
    });
    lbStmt.run({
      username,
      total_level: totalLevel,
      gp,
    });
  });

  tx();
}

export function getTopLeaderboard(limit = 15) {
  return db
    .prepare(
      `SELECT username, total_level, gp, updated_at
       FROM leaderboard
       ORDER BY total_level DESC, gp DESC
       LIMIT ?`
    )
    .all(limit);
}