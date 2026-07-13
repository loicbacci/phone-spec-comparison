import type { BenchmarkCategory } from "../schema/enums.js";

export type BenchmarkFloor = {
  benchmarkTypeId: string;
  minScore: number;
  sourceProcessorId?: string;
};

export function matchesOrBenchmarkFloors(
  scores: Record<string, number | undefined>,
  floors: BenchmarkFloor[],
): boolean {
  if (floors.length === 0) return true;
  return floors.some((floor) => {
    const score = scores[floor.benchmarkTypeId];
    return score !== undefined && score >= floor.minScore;
  });
}

export function lacksAllBenchmarkFloors(
  scores: Record<string, number | undefined>,
  floors: BenchmarkFloor[],
): boolean {
  if (floors.length === 0) return false;
  return !floors.some((floor) => scores[floor.benchmarkTypeId] !== undefined);
}

export function computeAggregate(
  scores: Record<string, number | undefined>,
  suiteTypeIds: string[],
  maxByType: Record<string, number>,
): number | null {
  if (suiteTypeIds.length === 0) return null;
  const normalized: number[] = [];
  for (const typeId of suiteTypeIds) {
    const score = scores[typeId];
    const max = maxByType[typeId];
    if (score === undefined || max === undefined || max <= 0) return null;
    normalized.push((100 * score) / max);
  }
  if (normalized.length !== suiteTypeIds.length) return null;
  return normalized.reduce((a, b) => a + b, 0) / normalized.length;
}

export type ProviderKind = "specs" | "benchmarks" | "prices";

export interface ProviderPayload {
  phonePartial?: Record<string, unknown>;
  processorPartial?: Record<string, unknown>;
  benchmarks?: { benchmarkTypeSlug: string; score: number }[];
  price?: { amount: number; currency: string; url?: string; store?: string };
  sourceUrl?: string;
}

export interface DataProvider {
  id: string;
  name: string;
  kind: ProviderKind;
  search?(query: string): Promise<{ id: string; label: string }[]>;
  fetch?(externalId: string): Promise<ProviderPayload>;
  parseImport?(raw: string): Promise<ProviderPayload>;
}

export const benchmarkCategoryLabels: Record<BenchmarkCategory, string> = {
  cpu: "CPU",
  gpu: "GPU",
  gaming: "Gaming",
  other: "Other",
};
