import { z } from "zod";

export const processorVendorValues = [
  "qualcomm",
  "mediatek",
  "apple",
  "samsung",
  "google",
  "unisoc",
  "other",
] as const;

export type ProcessorVendor = (typeof processorVendorValues)[number];

export const processorVendorOrder: ProcessorVendor[] = [
  "qualcomm",
  "mediatek",
  "apple",
  "samsung",
  "google",
  "unisoc",
  "other",
];

export const processorVendorLabels: Record<ProcessorVendor, string> = {
  qualcomm: "Qualcomm",
  mediatek: "MediaTek",
  apple: "Apple",
  samsung: "Samsung",
  google: "Google",
  unisoc: "Unisoc",
  other: "Other",
};

export const osValues = ["android", "ios"] as const;
export type OsType = (typeof osValues)[number];

export const wifiValues = ["wifi5", "wifi6", "wifi6e", "wifi7"] as const;
export type WifiType = (typeof wifiValues)[number];

export const currencyValues = ["CHF", "EUR", "USD", "GBP"] as const;
export type Currency = (typeof currencyValues)[number];

export const benchmarkCategoryValues = ["cpu", "gpu", "gaming", "other"] as const;
export type BenchmarkCategory = (typeof benchmarkCategoryValues)[number];

export const customFieldTypeValues = ["number", "boolean"] as const;
export type CustomFieldType = (typeof customFieldTypeValues)[number];
