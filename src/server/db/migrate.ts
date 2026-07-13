import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { getDatabasePath } from "./client.js";

const migrationsSql = `
CREATE TABLE IF NOT EXISTS processors (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  name TEXT NOT NULL,
  max_clock_mhz INTEGER NOT NULL,
  cores INTEGER NOT NULL,
  threads INTEGER NOT NULL,
  core_details TEXT NOT NULL,
  gpu TEXT NOT NULL,
  announced_on TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS variant_groups (
  id TEXT PRIMARY KEY,
  name TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS phones (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  released_on TEXT NOT NULL,
  weight_g INTEGER NOT NULL,
  ip_rating TEXT NOT NULL,
  os TEXT NOT NULL,
  processor_id TEXT NOT NULL,
  refresh_hz INTEGER NOT NULL,
  screen_inches REAL NOT NULL,
  resolution_w INTEGER NOT NULL,
  resolution_h INTEGER NOT NULL,
  storage_gb INTEGER NOT NULL,
  ram_gb INTEGER NOT NULL,
  storage_speed TEXT NOT NULL,
  battery_mah INTEGER NOT NULL,
  charge_watt INTEGER NOT NULL,
  eu_battery_endurance TEXT NOT NULL,
  eu_battery_endurance_minutes INTEGER NOT NULL,
  stereo_speakers INTEGER NOT NULL,
  wifi TEXT NOT NULL,
  bluetooth TEXT NOT NULL,
  usb_speed TEXT NOT NULL,
  camera_back_text TEXT NOT NULL,
  camera_front_text TEXT NOT NULL,
  price REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'CHF',
  buy_url TEXT NOT NULL,
  buy_store TEXT NOT NULL,
  image_original_url TEXT,
  image_path TEXT,
  notes TEXT,
  variant_group_id TEXT,
  is_base INTEGER NOT NULL DEFAULT 1,
  variant_sort_order INTEGER NOT NULL DEFAULT 0,
  overrides_json TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS benchmark_types (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  version TEXT NOT NULL,
  category TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'score',
  higher_is_better INTEGER NOT NULL DEFAULT 1,
  description TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS processor_benchmarks (
  id TEXT PRIMARY KEY,
  processor_id TEXT NOT NULL,
  benchmark_type_id TEXT NOT NULL,
  score REAL NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS benchmark_type_stats (
  benchmark_type_id TEXT PRIMARY KEY,
  max_score REAL NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_field_defs (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  type TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS phone_custom_values (
  id TEXT PRIMARY KEY,
  phone_id TEXT NOT NULL,
  custom_field_id TEXT NOT NULL,
  value_number REAL,
  value_boolean INTEGER
);

CREATE TABLE IF NOT EXISTS filter_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  filters_json TEXT NOT NULL,
  sort_json TEXT,
  columns_json TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id TEXT PRIMARY KEY,
  visible_columns TEXT NOT NULL,
  aggregate_benchmark_type_ids TEXT,
  group_variants INTEGER NOT NULL DEFAULT 0,
  page_size INTEGER DEFAULT 50
);

CREATE TABLE IF NOT EXISTS user (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  emailVerified INTEGER NOT NULL DEFAULT 0,
  image TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY,
  expiresAt INTEGER NOT NULL,
  token TEXT NOT NULL UNIQUE,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  ipAddress TEXT,
  userAgent TEXT,
  userId TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS account (
  id TEXT PRIMARY KEY,
  accountId TEXT NOT NULL,
  providerId TEXT NOT NULL,
  userId TEXT NOT NULL,
  accessToken TEXT,
  refreshToken TEXT,
  idToken TEXT,
  accessTokenExpiresAt INTEGER,
  refreshTokenExpiresAt INTEGER,
  scope TEXT,
  password TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS verification (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  expiresAt INTEGER NOT NULL,
  createdAt INTEGER,
  updatedAt INTEGER
);
`;

export function runMigrations(dbPath = getDatabasePath()) {
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const sqlite = new Database(dbPath);
  sqlite.exec(migrationsSql);
  sqlite.close();
}

if (process.argv[1]?.includes("migrate")) {
  runMigrations();
  console.log("Migrations applied to", getDatabasePath());
}
