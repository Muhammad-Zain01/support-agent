import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { emptyBusiness, type Business, type Lead } from "./models";
import type { Ticket } from "./tickets";

type Records = { tickets: Ticket; leads: Lead };
const globalDb = globalThis as unknown as { supportDatabase?: DatabaseSync };
function database() {
  if (globalDb.supportDatabase) return globalDb.supportDatabase;
  const path = resolve(process.env.DATABASE_PATH || "data/support.sqlite");
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS tickets (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS leads (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS business (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS tool_results (id TEXT PRIMARY KEY, payload TEXT NOT NULL);`);
  globalDb.supportDatabase = db;
  return db;
}
export function listRecords<K extends keyof Records>(table: K): Records[K][] {
  return database()
    .prepare(
      `SELECT payload FROM ${table} ORDER BY json_extract(payload, '$.createdAt') DESC`,
    )
    .all()
    .map((row) => JSON.parse(row.payload as string));
}
export function createRecord<K extends keyof Records>(
  table: K,
  input: Omit<Records[K], "id" | "createdAt">,
): Records[K] {
  const record = {
    ...input,
    id: `${table === "tickets" ? "TK" : "LD"}-${randomUUID()}`,
    createdAt: new Date().toISOString(),
  } as Records[K];
  database()
    .prepare(`INSERT INTO ${table} (id,payload) VALUES (?,?)`)
    .run(record.id, JSON.stringify(record));
  return record;
}
export function updateRecord<K extends keyof Records>(
  table: K,
  id: string,
  patch: Partial<Records[K]>,
  validate: (value: unknown) => unknown,
): Records[K] | null {
  const db = database();
  return transaction(() => {
    const row = db.prepare(`SELECT payload FROM ${table} WHERE id=?`).get(id);
    if (!row) return null;
    const previous = JSON.parse(row.payload as string);
    const fields = validate({ ...previous, ...patch }) as object;
    const record = {
      ...fields,
      id: previous.id,
      createdAt: previous.createdAt,
    } as Records[K];
    db.prepare(`UPDATE ${table} SET payload=? WHERE id=?`).run(
      JSON.stringify(record),
      id,
    );
    return record;
  });
}
export function importTickets(tickets: Ticket[]) {
  return transaction(() => {
    const insert = database().prepare(
      "INSERT OR IGNORE INTO tickets (id,payload) VALUES (?,?)",
    );
    for (const ticket of tickets) insert.run(ticket.id, JSON.stringify(ticket));
    return listRecords("tickets");
  });
}
export function getBusiness(): Business {
  const row = database()
    .prepare("SELECT payload FROM business WHERE id=1")
    .get();
  return row ? JSON.parse(row.payload as string) : emptyBusiness;
}
export function saveBusiness(business: Business) {
  database()
    .prepare(
      "INSERT INTO business (id,payload) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload",
    )
    .run(JSON.stringify(business));
  return business;
}
function transaction<T>(operation: () => T): T {
  const db = database();
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = operation();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
export function toolResult(id: string, operation: () => unknown) {
  return transaction(() => {
    const db = database();
    const previous = db
      .prepare("SELECT payload FROM tool_results WHERE id=?")
      .get(id);
    if (previous) return previous.payload as string;
    const result = JSON.stringify(operation());
    db.prepare("INSERT INTO tool_results (id,payload) VALUES (?,?)").run(
      id,
      result,
    );
    return result;
  });
}
