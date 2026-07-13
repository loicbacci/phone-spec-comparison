import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env");
const force = process.argv.includes("--force");

if (existsSync(envPath) && !force) {
  console.error(".env already exists. Run with --force to overwrite.");
  process.exit(1);
}

const secret = randomBytes(32).toString("base64url");
const registrationCode = randomBytes(12).toString("base64url");

const content = [
  "PORT=3000",
  `BETTER_AUTH_SECRET=${secret}`,
  "BETTER_AUTH_URL=http://localhost:5173",
  `REGISTRATION_CODE=${registrationCode}`,
  "DATABASE_PATH=./data/app.db",
  "",
].join("\n");

writeFileSync(envPath, content, "utf8");

console.log(`Wrote ${envPath}`);
console.log(`Invite code (REGISTRATION_CODE): ${registrationCode}`);
