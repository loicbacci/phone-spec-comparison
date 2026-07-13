import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { runMigrations } from "../../src/server/db/migrate.js";
import { createDb, closeDb, getSqlite } from "../../src/server/db/client.js";
import { createApp } from "../../src/server/app.js";
import { createAuth, validateRegistrationCode } from "../../src/server/auth.js";
import * as catalog from "../../src/server/services/catalog.js";
import { makeProcessorInput, makePhoneInput } from "../fixtures/factories.js";

let dbPath: string;
let db: ReturnType<typeof createDb>;
let app: ReturnType<typeof createApp>;
let auth: ReturnType<typeof createAuth>;

beforeEach(() => {
  process.env.REGISTRATION_CODE = "test-invite";
  process.env.BETTER_AUTH_SECRET = "test-secret-key-at-least-32-chars-long!!";
  process.env.BETTER_AUTH_URL = "http://localhost:3000";
  dbPath = path.join(os.tmpdir(), `phone-spec-test-${Date.now()}-${Math.random()}.db`);
  process.env.DATABASE_PATH = dbPath;
  runMigrations(dbPath);
  const sqlite = getSqlite(dbPath);
  db = createDb(dbPath);
  auth = createAuth(sqlite);
  app = createApp(db, auth);
});

afterEach(() => {
  closeDb();
  try {
    if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
  } catch {
    // Windows may keep file locked briefly
  }
});

async function registerAndLogin() {
  const email = `user${Date.now()}@test.com`;
  const password = "password123";
  const reg = await app.request("/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name: "Test", registrationCode: "test-invite" }),
  });
  expect(reg.status).toBe(200);
  const setCookie = reg.headers.get("set-cookie") ?? "";
  const login = await app.request("/api/auth/sign-in/email", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie: setCookie },
    body: JSON.stringify({ email, password }),
  });
  const cookie = login.headers.get("set-cookie") ?? setCookie;
  return cookie;
}

describe("auth", () => {
  it("rejects invalid invite code", () => {
    expect(validateRegistrationCode("wrong")).toBe(false);
  });

  it("registers with valid invite", async () => {
    const res = await app.request("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "a@test.com",
        password: "password123",
        name: "A",
        registrationCode: "test-invite",
      }),
    });
    expect(res.status).toBe(200);
  });
});

describe("processors", () => {
  it("creates and lists by brand", async () => {
    const cookie = await registerAndLogin();
    await catalog.createProcessor(db, makeProcessorInput());
    const res = await app.request("/api/processors", { headers: { cookie } });
    const list = await res.json();
    expect(list.length).toBe(1);
    expect(list[0].displayName).toContain("Qualcomm");
  });
});

describe("phones", () => {
  it("creates phone with required fields", async () => {
    const cookie = await registerAndLogin();
    const proc = await catalog.createProcessor(db, makeProcessorInput());
    await catalog.createPhone(db, makePhoneInput({ processorId: proc.id }));
    const res = await app.request("/api/phones", { headers: { cookie } });
    const body = await res.json();
    expect(body.phones.length).toBe(1);
  });
});

describe("variants", () => {
  it("inherits and overrides", async () => {
    const proc = await catalog.createProcessor(db, makeProcessorInput({ name: "Test SoC" }));
    const procs = await catalog.listProcessors(db);
    const phone = await catalog.createPhone(db, makePhoneInput({ processorId: procs[0].id }));
    const variant = await catalog.createVariant(db, phone.variantGroupId!, 1, {
      storageGb: 256,
      price: 350,
    });
    expect(variant.storageGb).toBe(256);
    expect(variant.ramGb).toBe(8);
  });
});

describe("benchmarks", () => {
  it("stores scores and updates max", async () => {
    const proc = await catalog.createProcessor(db, makeProcessorInput());
    const type = await catalog.upsertBenchmarkType(db, {
      slug: "geekbench-6",
      name: "Geekbench",
      version: "6",
      category: "cpu",
    });
    await catalog.setProcessorBenchmark(db, proc.id, type.id, 3200);
    const detail = await catalog.getProcessor(db, proc.id);
    expect(detail?.benchmarks?.[0]?.score).toBe(3200);
  });
});

describe("preferences", () => {
  it("saves column prefs", async () => {
    const cookie = await registerAndLogin();
    const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
    const prefs = await catalog.savePreferences(db, session!.user.id, {
      visibleColumns: ["brand", "model"],
    });
    expect(prefs.visibleColumns).toEqual(["brand", "model"]);
  });

  it("computes aggregate score when suite configured", async () => {
    const cookie = await registerAndLogin();
    const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
    const proc = await catalog.createProcessor(db, makeProcessorInput());
    const type = await catalog.upsertBenchmarkType(db, {
      slug: "geekbench-6",
      name: "Geekbench",
      version: "6",
      category: "cpu",
    });
    await catalog.setProcessorBenchmark(db, proc.id, type.id, 3200);
    await catalog.savePreferences(db, session!.user.id, {
      aggregateBenchmarkTypeIds: [type.id],
    });
    const phone = await catalog.createPhone(db, makePhoneInput({ processorId: proc.id }));
    const res = await app.request("/api/phones", { headers: { cookie } });
    const body = await res.json();
    const listed = body.phones.find((p: { id: string }) => p.id === phone.id);
    expect(listed.aggregateScore).toBe(100);
  });
});

describe("filter profiles", () => {
  it("saves and lists profiles", async () => {
    const cookie = await registerAndLogin();
    const create = await app.request("/api/filter-profiles", {
      method: "POST",
      headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Budget",
        filtersJson: { search: "Nothing" },
        columnsJson: ["brand", "model", "price"],
      }),
    });
    expect(create.status).toBe(201);
    const list = await app.request("/api/filter-profiles", { headers: { cookie } });
    const profiles = await list.json();
    expect(profiles.some((p: { name: string }) => p.name === "Budget")).toBe(true);
  });
});

describe("custom fields", () => {
  it("stores phone custom values", async () => {
    const cookie = await registerAndLogin();
    const field = await catalog.createCustomField(db, {
      key: "has_5g",
      label: "5G",
      type: "boolean",
    });
    const proc = await catalog.createProcessor(db, makeProcessorInput());
    const phone = await catalog.createPhone(db, makePhoneInput({ processorId: proc.id }));
    const set = await app.request(`/api/phones/${phone.id}/custom-values`, {
      method: "POST",
      headers: { cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ customFieldId: field.id, value: true }),
    });
    expect(set.status).toBe(201);
    const get = await app.request(`/api/phones/${phone.id}/custom-values`, { headers: { cookie } });
    const data = await get.json();
    expect(data.values[field.id]).toBe(true);
  });
});
