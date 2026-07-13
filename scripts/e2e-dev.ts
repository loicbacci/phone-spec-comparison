import { spawn, spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

process.env.REGISTRATION_CODE = "dev-invite";
process.env.BETTER_AUTH_SECRET = "dev-secret-change-me-32chars-min!!";
process.env.BETTER_AUTH_URL = "http://localhost:5173";
process.env.DATABASE_PATH = path.join(root, "data", "e2e.db");

if (existsSync(process.env.DATABASE_PATH)) {
  rmSync(process.env.DATABASE_PATH);
}

spawnSync("npm", ["run", "db:migrate"], {
  cwd: root,
  stdio: "inherit",
  shell: true,
  env: process.env,
});

async function waitFor(url: string, attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const server = spawn("npx", ["tsx", "src/server/index.ts"], {
  cwd: root,
  stdio: "inherit",
  shell: true,
  env: process.env,
});

await waitFor("http://localhost:3000/api/health");

const client = spawn("npx", ["vite"], {
  cwd: root,
  stdio: "inherit",
  shell: true,
  env: process.env,
});

await waitFor("http://localhost:5173/");

function shutdown() {
  server.kill();
  client.kill();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

server.on("exit", (code) => {
  client.kill();
  process.exit(code ?? 1);
});

client.on("exit", (code) => {
  server.kill();
  process.exit(code ?? 1);
});
