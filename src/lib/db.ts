import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "backstage.db");

type G = typeof globalThis & { __backstageDb?: DatabaseSync };

function open(): DatabaseSync {
  const g = globalThis as G;
  if (g.__backstageDb) return g.__backstageDb;
  fs.mkdirSync(DIR, { recursive: true });
  const db = new DatabaseSync(FILE);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS docs (
      kind TEXT NOT NULL,
      id TEXT NOT NULL,
      parent TEXT,
      data TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (kind, id)
    );
    CREATE INDEX IF NOT EXISTS docs_parent ON docs (kind, parent);
    CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS mcp_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      at INTEGER NOT NULL,
      server TEXT NOT NULL,
      tool TEXT NOT NULL,
      summary TEXT NOT NULL,
      ms INTEGER NOT NULL,
      mode TEXT NOT NULL,
      ok INTEGER NOT NULL,
      event_id TEXT
    );
  `);
  g.__backstageDb = db;
  return db;
}

export const db = () => open();

type Row = { data: string };

export function put<T extends { id: string }>(kind: string, doc: T, parent?: string) {
  const created = (doc as { createdAt?: number; at?: number }).createdAt ?? (doc as { at?: number }).at ?? Date.now();
  db()
    .prepare(
      `INSERT INTO docs (kind, id, parent, data, created_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(kind, id) DO UPDATE SET data = excluded.data, parent = excluded.parent`,
    )
    .run(kind, doc.id, parent ?? null, JSON.stringify(doc), created);
  return doc;
}

export function get<T>(kind: string, id: string): T | undefined {
  const row = db().prepare(`SELECT data FROM docs WHERE kind = ? AND id = ?`).get(kind, id) as Row | undefined;
  return row ? (JSON.parse(row.data) as T) : undefined;
}

export function list<T>(kind: string, parent?: string): T[] {
  const rows = (
    parent === undefined
      ? db().prepare(`SELECT data FROM docs WHERE kind = ? ORDER BY created_at ASC`).all(kind)
      : db().prepare(`SELECT data FROM docs WHERE kind = ? AND parent = ? ORDER BY created_at ASC`).all(kind, parent)
  ) as Row[];
  return rows.map((r) => JSON.parse(r.data) as T);
}

export function remove(kind: string, id: string) {
  db().prepare(`DELETE FROM docs WHERE kind = ? AND id = ?`).run(kind, id);
}

export function removeByParent(kind: string, parent: string) {
  db().prepare(`DELETE FROM docs WHERE kind = ? AND parent = ?`).run(kind, parent);
}

export function kvGet<T>(k: string, maxAgeMs?: number): T | undefined {
  const row = db().prepare(`SELECT v, at FROM kv WHERE k = ?`).get(k) as { v: string; at: number } | undefined;
  if (!row) return undefined;
  if (maxAgeMs && Date.now() - row.at > maxAgeMs) return undefined;
  return JSON.parse(row.v) as T;
}

export function kvSet(k: string, v: unknown) {
  db()
    .prepare(`INSERT INTO kv (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at`)
    .run(k, JSON.stringify(v), Date.now());
}

export function kvDel(k: string) {
  db().prepare(`DELETE FROM kv WHERE k = ?`).run(k);
}

export function wipe() {
  db().exec(`DELETE FROM docs; DELETE FROM mcp_log; DELETE FROM kv WHERE k NOT LIKE 'swiggy.%';`);
}
