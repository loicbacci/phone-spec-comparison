import { serve } from "@hono/node-server";
import { runMigrations } from "./db/migrate.js";
import { createDb, getSqlite } from "./db/client.js";
import { createAuth } from "./auth.js";
import { createApp, mountStatic } from "./app.js";

async function main() {
  runMigrations();
  const sqlite = getSqlite();
  const db = createDb();
  const auth = createAuth(sqlite);
  const app = createApp(db, auth);

  if (process.env.NODE_ENV === "production") {
    mountStatic(app);
  }

  const port = Number(process.env.PORT ?? 3000);
  serve({ fetch: app.fetch, port }, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
