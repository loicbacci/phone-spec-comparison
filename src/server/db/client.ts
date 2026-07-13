import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema.js";
import fs from "node:fs";
import path from "node:path";

export function getDatabasePath(): string {
  return process.env.DATABASE_PATH ?? "./data/app.db";
}

let sqliteInstance: Database.Database | null = null;

export function getSqlite(dbPath = getDatabasePath()) {
  if (!sqliteInstance) {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    sqliteInstance = new Database(dbPath);
    sqliteInstance.pragma("journal_mode = WAL");
    sqliteInstance.pragma("foreign_keys = ON");
  }
  return sqliteInstance;
}

export function createDb(dbPath = getDatabasePath()) {
  return drizzle(getSqlite(dbPath), { schema });
}

export function closeDb() {
  if (sqliteInstance) {
    sqliteInstance.close();
    sqliteInstance = null;
  }
}

export type AppDb = ReturnType<typeof createDb>;
