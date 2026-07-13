import { betterAuth } from "better-auth";
import type Database from "better-sqlite3";
import { getSqlite } from "./db/client.js";

export function createAuth(sqlite?: Database.Database) {
  const db = sqlite ?? getSqlite();
  return betterAuth({
    database: db,
    secret: process.env.BETTER_AUTH_SECRET ?? "dev-secret-change-me-32chars-min!!",
    baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
    emailAndPassword: {
      enabled: true,
    },
    trustedOrigins: [
      process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
      "http://localhost:5173",
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

export function validateRegistrationCode(code: string | undefined): boolean {
  const expected = process.env.REGISTRATION_CODE;
  if (!expected) return false;
  return code === expected;
}
