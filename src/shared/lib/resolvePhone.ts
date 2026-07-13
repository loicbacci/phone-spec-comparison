import type { PhoneCreateInput } from "../schema/phone.js";

export type ResolvedPhone = PhoneCreateInput & {
  id: string;
  isBase: boolean;
  variantGroupId: string | null;
  variantSortOrder: number;
  imagePath: string | null;
  euBatteryEnduranceMinutes: number;
  euBatteryEnduranceDisplay: string;
  releasedOn: string;
  announcedOn?: string;
};

export type PhoneOverrides = Partial<PhoneCreateInput> & Record<string, unknown>;

export function resolvePhone(
  base: Record<string, unknown>,
  variant: { overridesJson: string | null; isBase: boolean },
): Record<string, unknown> {
  if (variant.isBase || !variant.overridesJson) return { ...base };
  const overrides = JSON.parse(variant.overridesJson) as PhoneOverrides;
  const merged = { ...base, ...overrides };
  if (overrides.euBatteryEndurance && typeof overrides.euBatteryEndurance === "object") {
    const e = overrides.euBatteryEndurance as { display: string; minutes: number };
    merged.euBatteryEnduranceDisplay = e.display;
    merged.euBatteryEnduranceMinutes = e.minutes;
  }
  return merged;
}

import { processorVendorOrder } from "../schema/enums.js";

export function groupByBrand<T extends { brand: string }>(
  items: T[],
  labelMap: Record<string, string>,
): { brand: string; label: string; items: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const list = groups.get(item.brand) ?? [];
    list.push(item);
    groups.set(item.brand, list);
  }
  const orderIndex = (brand: string) => {
    const idx = processorVendorOrder.indexOf(brand as (typeof processorVendorOrder)[number]);
    return idx === -1 ? 999 : idx;
  };
  return Array.from(groups.entries())
    .sort(([a], [b]) => orderIndex(a) - orderIndex(b))
    .map(([brand, groupItems]) => ({
      brand,
      label: labelMap[brand] ?? brand,
      items: groupItems.sort((a, b) =>
        String((a as { name?: string }).name ?? "").localeCompare(
          String((b as { name?: string }).name ?? ""),
        ),
      ),
    }));
}
