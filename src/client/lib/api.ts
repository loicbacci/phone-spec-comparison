const API = "/api";

export async function api<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

export type Processor = {
  id: string;
  brand: string;
  brandLabel: string;
  name: string;
  displayName: string;
  maxClockMhz: number;
  cores: number;
  threads: number;
  coreDetails: string;
  gpu: string;
  announcedOn: string;
  benchmarks?: { id: string; benchmarkTypeId: string; score: number; benchmarkType?: BenchmarkType }[];
};

export type BenchmarkType = {
  id: string;
  slug: string;
  name: string;
  version: string;
  category: string;
};

export type Phone = {
  id: string;
  brand: string;
  model: string;
  releasedOn: string;
  weightG: number;
  ipRating: string;
  os: string;
  processorId: string;
  processor: Processor | null;
  refreshHz: number;
  screenInches: number;
  resolutionW: number;
  resolutionH: number;
  ppi: number;
  storageGb: number;
  ramGb: number;
  storageSpeed: string;
  batteryMah: number;
  chargeWatt: number;
  euBatteryEndurance: string;
  euBatteryEnduranceMinutes: number;
  stereoSpeakers: boolean;
  wifi: string;
  bluetooth: string;
  usbSpeed: string;
  cameraBackText: string;
  cameraFrontText: string;
  price: number;
  currency: string;
  buyUrl: string;
  buyStore: string;
  imagePath: string | null;
  notes: string | null;
  variantGroupId: string | null;
  isBase: boolean;
  variantSortOrder: number;
  benchmarkScores?: Record<string, number>;
  aggregateScore?: number | null;
  customValues?: Record<string, number | boolean>;
};

export type CustomFieldDef = {
  id: string;
  key: string;
  label: string;
  type: "number" | "boolean";
};

export type UserPreferences = {
  visibleColumns: string[];
  aggregateBenchmarkTypeIds: string[];
  groupVariants: boolean;
  pageSize: number;
};

export type FilterProfile = {
  id: string;
  name: string;
  filtersJson: string;
  sortJson: string | null;
  columnsJson: string | null;
};

export type PhoneListFilters = {
  search?: string;
  benchmarkFloors?: { benchmarkTypeId: string; minScore: string }[];
};

export const COLUMN_LABELS: Record<string, string> = {
  brand: "Brand",
  model: "Model",
  processor: "Chipset",
  storageGb: "Storage",
  ramGb: "RAM",
  screenInches: "Screen",
  price: "Price",
  releasedOn: "Release",
  weightG: "Weight",
  ipRating: "IP",
  refreshHz: "Hz",
  ppi: "PPI",
  batteryMah: "Battery",
  chargeWatt: "Charge",
  euBatteryEndurance: "EU label endurance",
  aggregateScore: "Aggregate (all suites)",
  wifi: "WiFi",
  actions: "Actions",
};

export async function login(email: string, password: string) {
  return api("/auth/sign-in/email", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function register(data: {
  email: string;
  password: string;
  name: string;
  registrationCode: string;
}) {
  return api("/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function logout() {
  return api("/auth/sign-out", { method: "POST", body: "{}" });
}

export async function getSession() {
  try {
    return await api<{ user: { id: string; email: string; name: string } }>("/auth/get-session");
  } catch {
    return null;
  }
}
