import { Hono } from "hono";
import { cors } from "hono/cors";
import { serveStatic } from "@hono/node-server/serve-static";
import type { AppDb } from "./db/client.js";
import type { Auth } from "./auth.js";
import { validateRegistrationCode } from "./auth.js";
import * as catalog from "./services/catalog.js";
import { saveImageFromBuffer, saveImageFromUrl, getImageAbsolutePath } from "./services/images.js";
import { providers } from "./providers/index.js";
import fs from "node:fs";

type Variables = { userId: string | null };

export function createApp(db: AppDb, auth: Auth) {
  const app = new Hono<{ Variables: Variables }>();

  app.use(
    "/api/*",
    cors({
      origin: ["http://localhost:5173", process.env.BETTER_AUTH_URL ?? "http://localhost:3000"],
      credentials: true,
    }),
  );

  app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

  app.post("/api/register", async (c) => {
    const body = await c.req.json();
    if (!validateRegistrationCode(body.registrationCode)) {
      return c.json({ error: "Invalid registration code" }, 403);
    }
    const res = await auth.api.signUpEmail({
      body: {
        email: body.email,
        password: body.password,
        name: body.name ?? body.email.split("@")[0],
      },
      asResponse: true,
    });
    return res;
  });

  app.use("/api/*", async (c, next) => {
    if (c.req.path.startsWith("/api/auth") || c.req.path === "/api/register") return next();
    if (c.req.path === "/api/health") return next();
    const session = await auth.api.getSession({ headers: c.req.raw.headers });
    if (!session) return c.json({ error: "Unauthorized" }, 401);
    c.set("userId", session.user.id);
    await next();
  });

  app.get("/api/health", (c) => c.json({ ok: true }));

  app.get("/api/processors", async (c) => c.json(await catalog.listProcessors(db)));

  app.get("/api/processors/:id", async (c) => {
    const proc = await catalog.getProcessor(db, c.req.param("id"));
    if (!proc) return c.json({ error: "Not found" }, 404);
    return c.json(proc);
  });

  app.post("/api/processors", async (c) => {
    try {
      const body = await c.req.json();
      return c.json(await catalog.createProcessor(db, body), 201);
    } catch (e) {
      return c.json({ error: String(e) }, 400);
    }
  });

  app.patch("/api/processors/:id", async (c) => {
    try {
      const updated = await catalog.updateProcessor(db, c.req.param("id"), await c.req.json());
      if (!updated) return c.json({ error: "Not found" }, 404);
      return c.json(updated);
    } catch (e) {
      return c.json({ error: String(e) }, 400);
    }
  });

  app.delete("/api/processors/:id", async (c) => {
    await catalog.deleteProcessor(db, c.req.param("id"));
    return c.json({ ok: true });
  });

  app.get("/api/phones", async (c) => {
    const search = c.req.query("search");
    const groupVariants = c.req.query("groupVariants") === "true";
    const floorsRaw = c.req.query("benchmarkFloors");
    const benchmarkFloors = floorsRaw ? JSON.parse(floorsRaw) : undefined;
    const phones = await catalog.listPhones(db, {
      search,
      groupVariants,
      benchmarkFloors,
      userId: c.get("userId")!,
    });
    const hidden =
      benchmarkFloors?.length > 0
        ? await catalog.countHiddenByBenchmarkFloors(db, benchmarkFloors)
        : 0;
    return c.json({ phones, hiddenByBenchmarks: hidden });
  });

  app.get("/api/phones/compare", async (c) => {
    const ids = (c.req.query("ids") ?? "").split(",").filter(Boolean);
    return c.json(await catalog.getPhonesForCompare(db, ids));
  });

  app.get("/api/phones/families", async (c) => c.json(await catalog.listFamilies(db)));

  app.get("/api/phones/:id", async (c) => {
    const phone = await catalog.getPhone(db, c.req.param("id"));
    if (!phone) return c.json({ error: "Not found" }, 404);
    return c.json(phone);
  });

  app.post("/api/phones", async (c) => {
    try {
      const body = await c.req.json();
      const phone = await catalog.createPhone(db, body);
      return c.json(phone, 201);
    } catch (e) {
      return c.json({ error: String(e) }, 400);
    }
  });

  app.post("/api/variants", async (c) => {
    try {
      const body = await c.req.json();
      const phone = await catalog.createVariant(
        db,
        body.variantGroupId,
        body.variantSortOrder,
        body.overrides ?? {},
      );
      return c.json(phone, 201);
    } catch (e) {
      return c.json({ error: String(e) }, 400);
    }
  });

  app.post("/api/phones/:id/variants", async (c) => {
    try {
      const body = await c.req.json();
      const phone = await catalog.createVariant(
        db,
        body.variantGroupId,
        body.variantSortOrder,
        body.overrides ?? {},
      );
      return c.json(phone, 201);
    } catch (e) {
      return c.json({ error: String(e) }, 400);
    }
  });

  app.patch("/api/phones/:id", async (c) => {
    try {
      const updated = await catalog.updatePhone(db, c.req.param("id"), await c.req.json());
      if (!updated) return c.json({ error: "Not found" }, 404);
      return c.json(updated);
    } catch (e) {
      return c.json({ error: String(e) }, 400);
    }
  });

  app.delete("/api/phones/:id", async (c) => {
    await catalog.deletePhone(db, c.req.param("id"));
    return c.json({ ok: true });
  });

  app.post("/api/phones/:id/image", async (c) => {
    const phoneId = c.req.param("id");
    const contentType = c.req.header("content-type") ?? "";
    let imagePath: string;
    if (contentType.includes("application/json")) {
      const { url } = await c.req.json();
      imagePath = await saveImageFromUrl(phoneId, url);
    } else {
      const buffer = Buffer.from(await c.req.arrayBuffer());
      imagePath = await saveImageFromBuffer(phoneId, buffer);
    }
    await catalog.updatePhone(db, phoneId, {});
    const phone = await catalog.getPhone(db, phoneId);
    if (phone) {
      const { phones: phoneTable } = await import("./db/schema.js");
      const { eq } = await import("drizzle-orm");
      await db.update(phoneTable).set({ imagePath, updatedAt: new Date().toISOString() }).where(eq(phoneTable.id, phoneId));
    }
    return c.json({ imagePath });
  });

  app.get("/api/images/*", async (c) => {
    const rel = c.req.path.replace("/api/images/", "");
    const abs = getImageAbsolutePath(rel);
    if (!fs.existsSync(abs)) return c.notFound();
    const data = fs.readFileSync(abs);
    return new Response(data, { headers: { "Content-Type": "image/webp" } });
  });

  app.get("/api/benchmark-types", async (c) => c.json(await catalog.listBenchmarkTypes(db)));
  app.post("/api/benchmark-types", async (c) => {
    const body = await c.req.json();
    return c.json(await catalog.upsertBenchmarkType(db, body), 201);
  });

  app.post("/api/processors/:id/benchmarks", async (c) => {
    const body = await c.req.json();
    const row = await catalog.setProcessorBenchmark(
      db,
      c.req.param("id"),
      body.benchmarkTypeId,
      body.score,
    );
    return c.json(row, 201);
  });

  app.get("/api/me/preferences", async (c) =>
    c.json(await catalog.getPreferences(db, c.get("userId")!)),
  );
  app.patch("/api/me/preferences", async (c) =>
    c.json(await catalog.savePreferences(db, c.get("userId")!, await c.req.json())),
  );

  app.get("/api/custom-fields", async (c) => c.json(await catalog.listCustomFields(db)));
  app.post("/api/custom-fields", async (c) =>
    c.json(await catalog.createCustomField(db, await c.req.json()), 201),
  );

  app.get("/api/phones/:id/custom-values", async (c) => {
    const phone = await catalog.getPhone(db, c.req.param("id"));
    if (!phone) return c.json({ error: "Not found" }, 404);
    return c.json(await catalog.getPhoneCustomValues(db, c.req.param("id")));
  });

  app.post("/api/phones/:id/custom-values", async (c) => {
    const body = await c.req.json();
    return c.json(
      await catalog.setPhoneCustomValue(db, c.req.param("id"), body.customFieldId, body.value),
      201,
    );
  });

  app.get("/api/filter-profiles", async (c) =>
    c.json(await catalog.listFilterProfiles(db, c.get("userId")!)),
  );
  app.post("/api/filter-profiles", async (c) =>
    c.json(await catalog.saveFilterProfile(db, c.get("userId")!, await c.req.json()), 201),
  );
  app.delete("/api/filter-profiles/:id", async (c) => {
    await catalog.deleteFilterProfile(db, c.req.param("id"), c.get("userId")!);
    return c.json({ ok: true });
  });

  app.get("/api/providers", (c) =>
    c.json(providers.map((p) => ({ id: p.id, name: p.name, kind: p.kind }))),
  );

  app.post("/api/providers/:id/import", async (c) => {
    const provider = providers.find((p) => p.id === c.req.param("id"));
    if (!provider?.parseImport) return c.json({ error: "Provider not found" }, 404);
    const { raw } = await c.req.json();
    const payload = await provider.parseImport(raw);
    return c.json(payload);
  });

  return app;
}

export function mountStatic(app: Hono) {
  app.use("/*", serveStatic({ root: "./dist/client" }));
  app.get("*", serveStatic({ path: "./dist/client/index.html" }));
}
