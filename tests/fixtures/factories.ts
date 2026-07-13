import { processorCreateSchema } from "../../src/shared/schema/processor.js";
import { phoneCreateSchema } from "../../src/shared/schema/phone.js";
import { parseDateDdMmYyyy, formatDateDdMmYyyy } from "../../src/shared/schema/dates.js";
import { parseEuEndurance, formatEuEndurance } from "../../src/shared/schema/endurance.js";
import { computePpi } from "../../src/shared/lib/ppi.js";
import { explainIpRating } from "../../src/shared/lib/ipRating.js";
import { groupByBrand, resolvePhone } from "../../src/shared/lib/resolvePhone.js";
import {
  matchesOrBenchmarkFloors,
  lacksAllBenchmarkFloors,
  computeAggregate,
} from "../../src/shared/lib/benchmarks.js";

export function makeProcessorInput(overrides: Record<string, unknown> = {}) {
  return {
    brand: "qualcomm",
    name: "Snapdragon 7s Gen 3",
    maxClockMhz: 2630,
    cores: 8,
    threads: 8,
    coreDetails: "1 x 2.5 GHz Cortex-A720, 3 x 2.4 GHz Cortex-A720, 4 x 1.8 GHz Cortex-A520",
    gpu: "Qualcomm Adreno 810",
    announcedOn: "17/11/2023",
    ...overrides,
  };
}

export function makePhoneInput(overrides: Record<string, unknown> = {}) {
  return {
    brand: "Nothing",
    model: "Phone (3a)",
    releasedOn: "11/03/2025",
    weightG: 201,
    ipRating: "IP64",
    os: "android",
    processorId: "proc-1",
    refreshHz: 120,
    screenInches: 6.77,
    resolutionW: 1080,
    resolutionH: 2392,
    storageGb: 128,
    ramGb: 8,
    storageSpeed: "UFS 2.2",
    batteryMah: 5000,
    chargeWatt: 50,
    euBatteryEndurance: "43:56h",
    stereoSpeakers: true,
    wifi: "wifi6",
    bluetooth: "5.4",
    usbSpeed: "2.0",
    cameraBackText: "50 MP wide + 50 MP telephoto + 8 MP ultrawide",
    cameraFrontText: "32 MP wide",
    price: 300,
    currency: "CHF",
    buyUrl: "https://example.com/phone",
    buyStore: "Digitec",
    ...overrides,
  };
}

export { processorCreateSchema, phoneCreateSchema, parseDateDdMmYyyy, formatDateDdMmYyyy };
export { parseEuEndurance, formatEuEndurance, computePpi, explainIpRating, groupByBrand, resolvePhone };
export { matchesOrBenchmarkFloors, lacksAllBenchmarkFloors, computeAggregate };
