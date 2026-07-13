import type { DataProvider } from "../../shared/lib/benchmarks.js";

export const manualPasteProvider: DataProvider = {
  id: "manual-paste",
  name: "Manual paste (JSON)",
  kind: "specs",
  async parseImport(raw: string) {
    try {
      return JSON.parse(raw) as import("../../shared/lib/benchmarks.js").ProviderPayload;
    } catch {
      throw new Error("Invalid JSON");
    }
  },
};

export const gsmarenaStub: DataProvider = {
  id: "gsmarena",
  name: "GSMArena (stub)",
  kind: "specs",
};

export const notebookcheckStub: DataProvider = {
  id: "notebookcheck",
  name: "Notebookcheck (stub)",
  kind: "benchmarks",
};

export const providers: DataProvider[] = [
  manualPasteProvider,
  gsmarenaStub,
  notebookcheckStub,
];
