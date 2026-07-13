import { describe, it, expect } from "vitest";
import {
  parseDateDdMmYyyy,
  formatDateDdMmYyyy,
  parseEuEndurance,
  formatEuEndurance,
  computePpi,
  explainIpRating,
  groupByBrand,
  resolvePhone,
  matchesOrBenchmarkFloors,
  lacksAllBenchmarkFloors,
  computeAggregate,
  processorCreateSchema,
  phoneCreateSchema,
  makeProcessorInput,
  makePhoneInput,
} from "../fixtures/factories.js";

describe("parseDateDdMmYyyy", () => {
  it("parses valid date", () => {
    expect(parseDateDdMmYyyy("11/03/2025")).toBe("2025-03-11");
  });
  it("rejects invalid", () => {
    expect(() => parseDateDdMmYyyy("2025-03-11")).toThrow();
  });
});

describe("formatDateDdMmYyyy", () => {
  it("formats iso", () => {
    expect(formatDateDdMmYyyy("2025-03-11")).toBe("11/03/2025");
  });
});

describe("parseEuEndurance", () => {
  it("parses 43:56h", () => {
    expect(parseEuEndurance("43:56h")).toEqual({ display: "43:56h", minutes: 43 * 60 + 56 });
  });
});

describe("formatEuEndurance", () => {
  it("formats minutes", () => {
    expect(formatEuEndurance(43 * 60 + 56)).toBe("43h 56m");
  });
});

describe("computePpi", () => {
  it("computes ppi for Nothing 3a resolution", () => {
    const ppi = computePpi(1080, 2392, 6.77);
    expect(ppi).toBeGreaterThan(380);
    expect(ppi).toBeLessThan(400);
  });
});

describe("explainIpRating", () => {
  it("explains IP64", () => {
    expect(explainIpRating("IP64")).toContain("Dust tight");
  });
});

describe("groupByBrand", () => {
  it("groups qualcomm first", () => {
    const groups = groupByBrand(
      [
        { brand: "mediatek", name: "9300" },
        { brand: "qualcomm", name: "8 Gen 3" },
      ],
      { qualcomm: "Qualcomm", mediatek: "MediaTek" },
    );
    expect(groups[0].brand).toBe("qualcomm");
  });
});

describe("resolvePhone", () => {
  it("merges overrides", () => {
    const base = { storageGb: 128, ramGb: 8, price: 300 };
    const merged = resolvePhone(base, {
      isBase: false,
      overridesJson: JSON.stringify({ storageGb: 256, price: 350 }),
    });
    expect(merged.storageGb).toBe(256);
    expect(merged.ramGb).toBe(8);
  });
});

describe("benchmark OR filter", () => {
  it("matches any floor", () => {
    const scores = { gb6: 2000, gb5: 1800 };
    expect(
      matchesOrBenchmarkFloors(scores, [
        { benchmarkTypeId: "gb6", minScore: 1900 },
        { benchmarkTypeId: "gb5", minScore: 1900 },
      ]),
    ).toBe(true);
  });
  it("lacks all when no scores", () => {
    expect(
      lacksAllBenchmarkFloors({}, [
        { benchmarkTypeId: "gb6", minScore: 1 },
      ]),
    ).toBe(true);
  });
});

describe("computeAggregate", () => {
  it("returns null if any missing", () => {
    expect(
      computeAggregate({ a: 50 }, ["a", "b"], { a: 100, b: 100 }),
    ).toBeNull();
  });
  it("normalizes equal weights", () => {
    expect(computeAggregate({ a: 50, b: 100 }, ["a", "b"], { a: 100, b: 100 })).toBe(75);
  });
});

describe("schemas", () => {
  it("accepts processor input", () => {
    expect(processorCreateSchema.parse(makeProcessorInput()).announcedOn).toBe("2023-11-17");
  });
  it("accepts phone input", () => {
    const parsed = phoneCreateSchema.parse(makePhoneInput());
    expect(parsed.euBatteryEndurance.minutes).toBe(43 * 60 + 56);
  });
});
