import { randomUUID } from "node:crypto";
import { eq, asc, and } from "drizzle-orm";
import type { AppDb } from "../db/client.js";
import {
  processors,
  phones,
  variantGroups,
  benchmarkTypes,
  processorBenchmarks,
  benchmarkTypeStats,
  customFieldDefs,
  phoneCustomValues,
  filterProfiles,
  userPreferences,
} from "../db/schema.js";
import { processorCreateSchema } from "../../shared/schema/processor.js";
import { phoneCreateSchema } from "../../shared/schema/phone.js";
import { processorVendorLabels } from "../../shared/schema/enums.js";
import { computePpi } from "../../shared/lib/ppi.js";
import { resolvePhone } from "../../shared/lib/resolvePhone.js";
import {
  matchesOrBenchmarkFloors,
  lacksAllBenchmarkFloors,
  computeAggregate,
  type BenchmarkFloor,
} from "../../shared/lib/benchmarks.js";

function now() {
  return new Date().toISOString();
}

function id() {
  return randomUUID();
}

export function mapProcessor(row: typeof processors.$inferSelect) {
  return {
    id: row.id,
    brand: row.brand,
    brandLabel: processorVendorLabels[row.brand as keyof typeof processorVendorLabels] ?? row.brand,
    name: row.name,
    displayName: `${processorVendorLabels[row.brand as keyof typeof processorVendorLabels] ?? row.brand} · ${row.name}`,
    maxClockMhz: row.maxClockMhz,
    cores: row.cores,
    threads: row.threads,
    coreDetails: row.coreDetails,
    gpu: row.gpu,
    announcedOn: row.announcedOn,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapPhoneRow(
  row: typeof phones.$inferSelect,
  processor?: ReturnType<typeof mapProcessor>,
) {
  const ppi = computePpi(row.resolutionW, row.resolutionH, row.screenInches);
  return {
    id: row.id,
    brand: row.brand,
    model: row.model,
    releasedOn: row.releasedOn,
    weightG: row.weightG,
    ipRating: row.ipRating,
    os: row.os,
    processorId: row.processorId,
    processor: processor ?? null,
    refreshHz: row.refreshHz,
    screenInches: row.screenInches,
    resolutionW: row.resolutionW,
    resolutionH: row.resolutionH,
    ppi,
    storageGb: row.storageGb,
    ramGb: row.ramGb,
    storageSpeed: row.storageSpeed,
    batteryMah: row.batteryMah,
    chargeWatt: row.chargeWatt,
    euBatteryEndurance: row.euBatteryEndurance,
    euBatteryEnduranceMinutes: row.euBatteryEnduranceMinutes,
    stereoSpeakers: row.stereoSpeakers,
    wifi: row.wifi,
    bluetooth: row.bluetooth,
    usbSpeed: row.usbSpeed,
    cameraBackText: row.cameraBackText,
    cameraFrontText: row.cameraFrontText,
    price: row.price,
    currency: row.currency,
    buyUrl: row.buyUrl,
    buyStore: row.buyStore,
    imageOriginalUrl: row.imageOriginalUrl,
    imagePath: row.imagePath,
    notes: row.notes,
    variantGroupId: row.variantGroupId,
    isBase: row.isBase,
    variantSortOrder: row.variantSortOrder,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

async function getResolvedPhone(db: AppDb, row: typeof phones.$inferSelect) {
  let baseRow = row;
  if (!row.isBase && row.variantGroupId) {
    const [base] = await db
      .select()
      .from(phones)
      .where(and(eq(phones.variantGroupId, row.variantGroupId), eq(phones.isBase, true)));
    if (base) {
      const merged = resolvePhone(base as unknown as Record<string, unknown>, row) as Record<
        string,
        unknown
      >;
      baseRow = { ...base, ...merged, id: row.id, isBase: row.isBase, variantSortOrder: row.variantSortOrder, variantGroupId: row.variantGroupId, overridesJson: row.overridesJson } as typeof phones.$inferSelect;
    }
  }
  const [proc] = await db.select().from(processors).where(eq(processors.id, baseRow.processorId));
  return mapPhoneRow(baseRow, proc ? mapProcessor(proc) : undefined);
}

export async function listProcessors(db: AppDb) {
  const rows = await db.select().from(processors).orderBy(asc(processors.brand), asc(processors.name));
  return rows.map(mapProcessor);
}

export async function getProcessor(db: AppDb, processorId: string) {
  const [row] = await db.select().from(processors).where(eq(processors.id, processorId));
  if (!row) return null;
  const scores = await db
    .select()
    .from(processorBenchmarks)
    .where(eq(processorBenchmarks.processorId, processorId));
  const types = await db.select().from(benchmarkTypes);
  const typeMap = Object.fromEntries(types.map((t) => [t.id, t]));
  return {
    ...mapProcessor(row),
    benchmarks: scores.map((s) => ({
      id: s.id,
      benchmarkTypeId: s.benchmarkTypeId,
      benchmarkType: typeMap[s.benchmarkTypeId],
      score: s.score,
    })),
  };
}

export async function createProcessor(db: AppDb, input: unknown) {
  const data = processorCreateSchema.parse(input);
  const row = {
    id: id(),
    brand: data.brand,
    name: data.name,
    maxClockMhz: data.maxClockMhz,
    cores: data.cores,
    threads: data.threads,
    coreDetails: data.coreDetails,
    gpu: data.gpu,
    announcedOn: data.announcedOn,
    createdAt: now(),
    updatedAt: now(),
  };
  await db.insert(processors).values(row);
  return mapProcessor(row);
}

export async function updateProcessor(db: AppDb, processorId: string, input: unknown) {
  const data = processorCreateSchema.partial().parse(input);
  const [existing] = await db.select().from(processors).where(eq(processors.id, processorId));
  if (!existing) return null;
  const updated = {
    ...existing,
    ...data,
    updatedAt: now(),
  };
  await db.update(processors).set(updated).where(eq(processors.id, processorId));
  return mapProcessor(updated);
}

export async function deleteProcessor(db: AppDb, processorId: string) {
  await db.delete(processors).where(eq(processors.id, processorId));
}

function phoneInsertFromInput(data: ReturnType<typeof phoneCreateSchema.parse>, phoneId: string) {
  const endurance = data.euBatteryEndurance as { display: string; minutes: number };
  return {
    id: phoneId,
    brand: data.brand,
    model: data.model,
    releasedOn: data.releasedOn,
    weightG: data.weightG,
    ipRating: data.ipRating,
    os: data.os,
    processorId: data.processorId,
    refreshHz: data.refreshHz,
    screenInches: data.screenInches,
    resolutionW: data.resolutionW,
    resolutionH: data.resolutionH,
    storageGb: data.storageGb,
    ramGb: data.ramGb,
    storageSpeed: data.storageSpeed,
    batteryMah: data.batteryMah,
    chargeWatt: data.chargeWatt,
    euBatteryEndurance: endurance.display,
    euBatteryEnduranceMinutes: endurance.minutes,
    stereoSpeakers: data.stereoSpeakers,
    wifi: data.wifi,
    bluetooth: data.bluetooth,
    usbSpeed: data.usbSpeed,
    cameraBackText: data.cameraBackText,
    cameraFrontText: data.cameraFrontText,
    price: data.price,
    currency: data.currency,
    buyUrl: data.buyUrl,
    buyStore: data.buyStore,
    imageOriginalUrl: data.imageOriginalUrl ?? null,
    imagePath: null as string | null,
    notes: data.notes ?? null,
    variantGroupId: null as string | null,
    isBase: true,
    variantSortOrder: 0,
    overridesJson: null as string | null,
    createdAt: now(),
    updatedAt: now(),
  };
}

export async function createPhone(db: AppDb, input: unknown) {
  const data = phoneCreateSchema.parse(input);
  const phoneId = id();
  const groupId = id();
  await db.insert(variantGroups).values({ id: groupId, name: `${data.brand} ${data.model}`, createdAt: now() });
  const row = phoneInsertFromInput(data, phoneId);
  row.variantGroupId = groupId;
  await db.insert(phones).values(row);
  return getResolvedPhone(db, row);
}

export async function listPhones(
  db: AppDb,
  opts?: { search?: string; benchmarkFloors?: BenchmarkFloor[]; groupVariants?: boolean; userId?: string },
) {
  const rows = await db.select().from(phones).orderBy(asc(phones.brand), asc(phones.model));
  const allProcessors = await db.select().from(processors);
  const procMap = Object.fromEntries(allProcessors.map((p) => [p.id, mapProcessor(p)]));
  const allScores = await db.select().from(processorBenchmarks);
  const scoresByProc: Record<string, Record<string, number>> = {};
  for (const s of allScores) {
    scoresByProc[s.processorId] ??= {};
    scoresByProc[s.processorId][s.benchmarkTypeId] = s.score;
  }

  let resolved = await Promise.all(rows.map((r) => getResolvedPhone(db, r)));
  if (opts?.search) {
    const q = opts.search.toLowerCase();
    resolved = resolved.filter(
      (p) => p.brand.toLowerCase().includes(q) || p.model.toLowerCase().includes(q),
    );
  }
  if (opts?.benchmarkFloors?.length) {
    resolved = resolved.filter((p) => {
      const scores = scoresByProc[p.processorId] ?? {};
      if (lacksAllBenchmarkFloors(scores, opts.benchmarkFloors!)) return false;
      return matchesOrBenchmarkFloors(scores, opts.benchmarkFloors!);
    });
  }

  if (opts?.groupVariants) {
    const byGroup = new Map<string, typeof resolved>();
    for (const phone of resolved) {
      const gid = phone.variantGroupId ?? phone.id;
      const list = byGroup.get(gid) ?? [];
      list.push(phone);
      byGroup.set(gid, list);
    }
    resolved = Array.from(byGroup.values()).flatMap((group) =>
      [...group].sort((a, b) => a.variantSortOrder - b.variantSortOrder),
    );
  }

  const prefs = opts?.userId
    ? await getPreferences(db, opts.userId)
    : { aggregateBenchmarkTypeIds: [] as string[] };
  const suiteIds = prefs.aggregateBenchmarkTypeIds;
  const stats = await db.select().from(benchmarkTypeStats);
  const maxByType = Object.fromEntries(stats.map((s) => [s.benchmarkTypeId, s.maxScore]));

  const fieldDefs = await db.select().from(customFieldDefs).orderBy(asc(customFieldDefs.sortOrder));
  const allCustomValues = await db.select().from(phoneCustomValues);
  const customByPhone: Record<string, Record<string, number | boolean>> = {};
  for (const cv of allCustomValues) {
    customByPhone[cv.phoneId] ??= {};
    const field = fieldDefs.find((f) => f.id === cv.customFieldId);
    if (!field) continue;
    customByPhone[cv.phoneId][field.id] =
      field.type === "number" ? (cv.valueNumber as number) : (cv.valueBoolean as boolean);
  }

  return resolved.map((p) => ({
    ...p,
    processor: procMap[p.processorId] ?? p.processor,
    benchmarkScores: scoresByProc[p.processorId] ?? {},
    aggregateScore:
      suiteIds.length > 0
        ? computeAggregate(scoresByProc[p.processorId] ?? {}, suiteIds, maxByType)
        : null,
    customValues: customByPhone[p.id] ?? {},
  }));
}

export async function getPhone(db: AppDb, phoneId: string) {
  const [row] = await db.select().from(phones).where(eq(phones.id, phoneId));
  if (!row) return null;
  return getResolvedPhone(db, row);
}

export async function updatePhone(db: AppDb, phoneId: string, input: unknown) {
  const data = phoneCreateSchema.partial().parse(input);
  const [existing] = await db.select().from(phones).where(eq(phones.id, phoneId));
  if (!existing) return null;
  const patch: Record<string, unknown> = { ...data, updatedAt: now() };
  if (data.euBatteryEndurance) {
    const e = data.euBatteryEndurance as { display: string; minutes: number };
    patch.euBatteryEndurance = e.display;
    patch.euBatteryEnduranceMinutes = e.minutes;
  }
  await db.update(phones).set(patch as never).where(eq(phones.id, phoneId));
  const [updated] = await db.select().from(phones).where(eq(phones.id, phoneId));
  return getResolvedPhone(db, updated);
}

export async function deletePhone(db: AppDb, phoneId: string) {
  await db.delete(phones).where(eq(phones.id, phoneId));
}

export async function createVariant(
  db: AppDb,
  variantGroupId: string,
  variantSortOrder: number,
  overrides: Record<string, unknown>,
) {
  const [base] = await db
    .select()
    .from(phones)
    .where(and(eq(phones.variantGroupId, variantGroupId), eq(phones.isBase, true)));
  if (!base) throw new Error("Base phone not found for variant group");
  const variantId = id();
  const partial = phoneCreateSchema.partial().parse(overrides);
  const row = {
    id: variantId,
    brand: base.brand,
    model: base.model,
    releasedOn: base.releasedOn,
    weightG: base.weightG,
    ipRating: base.ipRating,
    os: base.os,
    processorId: base.processorId,
    refreshHz: base.refreshHz,
    screenInches: base.screenInches,
    resolutionW: base.resolutionW,
    resolutionH: base.resolutionH,
    storageGb: base.storageGb,
    ramGb: base.ramGb,
    storageSpeed: base.storageSpeed,
    batteryMah: base.batteryMah,
    chargeWatt: base.chargeWatt,
    euBatteryEndurance: base.euBatteryEndurance,
    euBatteryEnduranceMinutes: base.euBatteryEnduranceMinutes,
    stereoSpeakers: base.stereoSpeakers,
    wifi: base.wifi,
    bluetooth: base.bluetooth,
    usbSpeed: base.usbSpeed,
    cameraBackText: base.cameraBackText,
    cameraFrontText: base.cameraFrontText,
    price: base.price,
    currency: base.currency,
    buyUrl: base.buyUrl,
    buyStore: base.buyStore,
    imageOriginalUrl: base.imageOriginalUrl,
    imagePath: base.imagePath,
    notes: base.notes,
    variantGroupId,
    isBase: false,
    variantSortOrder,
    overridesJson: JSON.stringify(partial),
    createdAt: now(),
    updatedAt: now(),
  };
  await db.insert(phones).values(row);
  return getResolvedPhone(db, row);
}

export async function listFamilies(db: AppDb) {
  const groups = await db.select().from(variantGroups);
  const allPhones = await db.select().from(phones);
  const withVariants = groups
    .map((g) => {
      const members = allPhones.filter((p) => p.variantGroupId === g.id);
      return { group: g, members };
    })
    .filter((f) => f.members.length > 1);
  const inGroupIds = new Set(withVariants.flatMap((f) => f.members.map((m) => m.id)));
  const noVariants = allPhones.filter((p) => p.isBase && !inGroupIds.has(p.id) && !allPhones.some((o) => o.variantGroupId === p.variantGroupId && o.id !== p.id));
  return { withVariants, noVariants };
}

export async function upsertBenchmarkType(db: AppDb, input: {
  slug: string;
  name: string;
  version: string;
  category: string;
  unit?: string;
  higherIsBetter?: boolean;
  description?: string;
}) {
  const row = {
    id: id(),
    slug: input.slug,
    name: input.name,
    version: input.version,
    category: input.category,
    unit: input.unit ?? "score",
    higherIsBetter: input.higherIsBetter ?? true,
    description: input.description ?? null,
    createdAt: now(),
  };
  await db.insert(benchmarkTypes).values(row);
  return row;
}

export async function listBenchmarkTypes(db: AppDb) {
  return db.select().from(benchmarkTypes).orderBy(asc(benchmarkTypes.name));
}

export async function setProcessorBenchmark(
  db: AppDb,
  processorId: string,
  benchmarkTypeId: string,
  score: number,
) {
  const existing = await db
    .select()
    .from(processorBenchmarks)
    .where(
      and(
        eq(processorBenchmarks.processorId, processorId),
        eq(processorBenchmarks.benchmarkTypeId, benchmarkTypeId),
      ),
    );
  const row = {
    id: existing[0]?.id ?? id(),
    processorId,
    benchmarkTypeId,
    score,
    createdAt: existing[0]?.createdAt ?? now(),
    updatedAt: now(),
  };
  if (existing[0]) {
    await db.update(processorBenchmarks).set(row).where(eq(processorBenchmarks.id, row.id));
  } else {
    await db.insert(processorBenchmarks).values(row);
  }
  const all = await db
    .select()
    .from(processorBenchmarks)
    .where(eq(processorBenchmarks.benchmarkTypeId, benchmarkTypeId));
  const maxScore = Math.max(...all.map((s) => s.score));
  await db
    .insert(benchmarkTypeStats)
    .values({ benchmarkTypeId, maxScore, updatedAt: now() })
    .onConflictDoUpdate({
      target: benchmarkTypeStats.benchmarkTypeId,
      set: { maxScore, updatedAt: now() },
    });
  return row;
}

export async function getPreferences(db: AppDb, userId: string) {
  const [row] = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId));
  const defaultCols = [
    "brand",
    "model",
    "processor",
    "storageGb",
    "ramGb",
    "screenInches",
    "price",
    "releasedOn",
    "actions",
  ];
  if (!row) {
    return {
      userId,
      visibleColumns: defaultCols,
      aggregateBenchmarkTypeIds: [] as string[],
      groupVariants: false,
      pageSize: 50,
    };
  }
  return {
    userId: row.userId,
    visibleColumns: JSON.parse(row.visibleColumns) as string[],
    aggregateBenchmarkTypeIds: row.aggregateBenchmarkTypeIds
      ? (JSON.parse(row.aggregateBenchmarkTypeIds) as string[])
      : [],
    groupVariants: row.groupVariants,
    pageSize: row.pageSize ?? 50,
  };
}

export async function savePreferences(
  db: AppDb,
  userId: string,
  prefs: {
    visibleColumns?: string[];
    aggregateBenchmarkTypeIds?: string[];
    groupVariants?: boolean;
    pageSize?: number;
  },
) {
  const existing = await getPreferences(db, userId);
  const row = {
    userId,
    visibleColumns: JSON.stringify(prefs.visibleColumns ?? existing.visibleColumns),
    aggregateBenchmarkTypeIds: JSON.stringify(
      prefs.aggregateBenchmarkTypeIds ?? existing.aggregateBenchmarkTypeIds,
    ),
    groupVariants: prefs.groupVariants ?? existing.groupVariants,
    pageSize: prefs.pageSize ?? existing.pageSize,
  };
  await db
    .insert(userPreferences)
    .values(row)
    .onConflictDoUpdate({ target: userPreferences.userId, set: row });
  return getPreferences(db, userId);
}

export async function listCustomFields(db: AppDb) {
  return db.select().from(customFieldDefs).orderBy(asc(customFieldDefs.sortOrder));
}

export async function createCustomField(
  db: AppDb,
  input: { key: string; label: string; type: "number" | "boolean"; sortOrder?: number },
) {
  const row = {
    id: id(),
    key: input.key,
    label: input.label,
    type: input.type,
    sortOrder: input.sortOrder ?? 0,
    createdAt: now(),
  };
  await db.insert(customFieldDefs).values(row);
  return row;
}

export async function listFilterProfiles(db: AppDb, userId: string) {
  return db.select().from(filterProfiles).where(eq(filterProfiles.userId, userId));
}

export async function saveFilterProfile(
  db: AppDb,
  userId: string,
  input: { name: string; filtersJson: unknown; sortJson?: unknown; columnsJson?: unknown },
) {
  const row = {
    id: id(),
    userId,
    name: input.name,
    filtersJson: JSON.stringify(input.filtersJson),
    sortJson: input.sortJson ? JSON.stringify(input.sortJson) : null,
    columnsJson: input.columnsJson ? JSON.stringify(input.columnsJson) : null,
    createdAt: now(),
  };
  await db.insert(filterProfiles).values(row);
  return row;
}

export async function deleteFilterProfile(db: AppDb, profileId: string, userId: string) {
  await db
    .delete(filterProfiles)
    .where(and(eq(filterProfiles.id, profileId), eq(filterProfiles.userId, userId)));
}

export async function getPhoneCustomValues(db: AppDb, phoneId: string) {
  const fieldDefs = await db.select().from(customFieldDefs).orderBy(asc(customFieldDefs.sortOrder));
  const values = await db.select().from(phoneCustomValues).where(eq(phoneCustomValues.phoneId, phoneId));
  const byField: Record<string, number | boolean> = {};
  for (const cv of values) {
    const field = fieldDefs.find((f) => f.id === cv.customFieldId);
    if (!field) continue;
    byField[field.id] =
      field.type === "number" ? (cv.valueNumber as number) : (cv.valueBoolean as boolean);
  }
  return { fields: fieldDefs, values: byField };
}

export async function setPhoneCustomValue(
  db: AppDb,
  phoneId: string,
  customFieldId: string,
  value: number | boolean,
) {
  const field = (await db.select().from(customFieldDefs).where(eq(customFieldDefs.id, customFieldId)))[0];
  if (!field) throw new Error("Custom field not found");
  const row = {
    id: id(),
    phoneId,
    customFieldId,
    valueNumber: field.type === "number" ? (value as number) : null,
    valueBoolean: field.type === "boolean" ? (value as boolean) : null,
  };
  await db.delete(phoneCustomValues).where(
    and(eq(phoneCustomValues.phoneId, phoneId), eq(phoneCustomValues.customFieldId, customFieldId)),
  );
  await db.insert(phoneCustomValues).values(row);
  return row;
}

export async function getPhonesForCompare(db: AppDb, ids: string[]) {
  const result = [];
  for (const phoneId of ids.slice(0, 4)) {
    const phone = await getPhone(db, phoneId);
    if (phone) {
      const proc = await getProcessor(db, phone.processorId);
      result.push({ ...phone, processorDetail: proc });
    }
  }
  return result;
}

export async function countHiddenByBenchmarkFloors(db: AppDb, floors: BenchmarkFloor[]) {
  const all = await listPhones(db);
  const allScores = await db.select().from(processorBenchmarks);
  const scoresByProc: Record<string, Record<string, number>> = {};
  for (const s of allScores) {
    scoresByProc[s.processorId] ??= {};
    scoresByProc[s.processorId][s.benchmarkTypeId] = s.score;
  }
  let hidden = 0;
  for (const p of all) {
    const scores = scoresByProc[p.processorId] ?? {};
    if (lacksAllBenchmarkFloors(scores, floors)) hidden++;
  }
  return hidden;
}
