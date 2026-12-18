import Database from "better-sqlite3";
import crypto from "crypto";
import { DB_FILE } from "../config";

const db = new Database(DB_FILE);
db.exec(`
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS workflows (id TEXT PRIMARY KEY, name TEXT NOT NULL, json TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS versions (workflow_id TEXT NOT NULL, version INTEGER NOT NULL, json TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (workflow_id, version));
CREATE TABLE IF NOT EXISTS shares (token TEXT PRIMARY KEY, workflow_id TEXT NOT NULL, created_at TEXT NOT NULL);
`);
if (!(db.prepare("PRAGMA table_info(workflows)").all() as any[]).some((c) => c.name === "user_id"))
  db.exec("ALTER TABLE workflows ADD COLUMN user_id INTEGER"); // migrate databases from before login existed

const MAX_VERSIONS = 50;
const parse = (r: any) => (r ? JSON.parse(r.json) : null);
const owns = (uid: number, id: string) =>
  !!db.prepare("SELECT 1 FROM workflows WHERE id = ? AND user_id = ?").get(id, uid);

// ---- users
export const findUser = (username: string) => db.prepare("SELECT * FROM users WHERE username = ?").get(username) as any;
export const createUser = (username: string, salt: string, hash: string): number =>
  Number(db.prepare("INSERT INTO users (username, salt, hash) VALUES (?, ?, ?)").run(username, salt, hash).lastInsertRowid);

// ---- workflows (always scoped to the owner)
export const listAll = (uid: number) =>
  db.prepare("SELECT json FROM workflows WHERE user_id = ? ORDER BY updated_at DESC").all(uid).map(parse);
export const getOne = (uid: number, id: string) =>
  parse(db.prepare("SELECT json FROM workflows WHERE id = ? AND user_id = ?").get(id, uid));

export const upsert = db.transaction((uid: number, wf: any) => {
  const row = db.prepare("SELECT user_id FROM workflows WHERE id = ?").get(wf.workflow_id) as any;
  if (row && row.user_id !== uid) throw new Error("Workflow not found");
  const json = JSON.stringify(wf);
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO workflows (id, name, json, updated_at, user_id) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, json = excluded.json, updated_at = excluded.updated_at`
  ).run(wf.workflow_id, wf.name, json, now, uid);
  const last = db.prepare("SELECT version, json FROM versions WHERE workflow_id = ? ORDER BY version DESC LIMIT 1").get(wf.workflow_id) as any;
  if (!last || last.json !== json) {
    db.prepare("INSERT INTO versions (workflow_id, version, json, created_at) VALUES (?, ?, ?, ?)").run(wf.workflow_id, (last?.version ?? 0) + 1, json, now);
    db.prepare("DELETE FROM versions WHERE workflow_id = ? AND version <= (SELECT MAX(version) FROM versions WHERE workflow_id = ?) - ?").run(wf.workflow_id, wf.workflow_id, MAX_VERSIONS);
  }
  return wf;
});

export const remove = db.transaction((uid: number, id: string) => {
  if (!owns(uid, id)) return false;
  db.prepare("DELETE FROM versions WHERE workflow_id = ?").run(id);
  db.prepare("DELETE FROM shares WHERE workflow_id = ?").run(id);
  db.prepare("DELETE FROM workflows WHERE id = ?").run(id);
  return true;
});

// ---- versions
export const listVersions = (uid: number, id: string) =>
  owns(uid, id) ? db.prepare("SELECT version, created_at FROM versions WHERE workflow_id = ? ORDER BY version DESC").all(id) : [];
export const getVersion = (uid: number, id: string, version: number) =>
  owns(uid, id) ? parse(db.prepare("SELECT json FROM versions WHERE workflow_id = ? AND version = ?").get(id, version)) : null;

// ---- sharing (read-only links)
export function share(uid: number, id: string): string | null {
  if (!owns(uid, id)) return null;
  const existing = db.prepare("SELECT token FROM shares WHERE workflow_id = ?").get(id) as any;
  if (existing) return existing.token;
  const token = crypto.randomBytes(16).toString("hex");
  db.prepare("INSERT INTO shares (token, workflow_id, created_at) VALUES (?, ?, ?)").run(token, id, new Date().toISOString());
  return token;
}
export const unshare = (uid: number, id: string) => owns(uid, id) && db.prepare("DELETE FROM shares WHERE workflow_id = ?").run(id).changes > 0;
export const getShared = (token: string) =>
  parse(db.prepare("SELECT w.json FROM shares s JOIN workflows w ON w.id = s.workflow_id WHERE s.token = ?").get(token));
