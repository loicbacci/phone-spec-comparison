import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "preact/hooks";
import { useLocation } from "preact-iso";
import { api, type Phone } from "../lib/api";
import { PhoneImage } from "../components/PhoneImage";
import { EuEnduranceLabel } from "../components/EuEnduranceLabel";
import { formatDateDdMmYyyy } from "@shared/schema/dates";
import { formatEuEndurance } from "@shared/schema/endurance";

type ComparePhone = Phone & { processorDetail?: { benchmarks?: { benchmarkType?: { name: string; version: string }; score: number }[] } };

const SPEC_ROWS: { label: string; key: (p: ComparePhone) => string; raw?: (p: ComparePhone) => string }[] = [
  { label: "Release", key: (p) => formatDateDdMmYyyy(p.releasedOn) },
  { label: "Weight", key: (p) => `${p.weightG} g` },
  { label: "IP rating", key: (p) => p.ipRating },
  { label: "OS", key: (p) => p.os },
  { label: "Chipset", key: (p) => p.processor?.displayName ?? "—" },
  { label: "Display", key: (p) => `${p.screenInches}" ${p.resolutionW}×${p.resolutionH} @ ${p.refreshHz}Hz` },
  { label: "PPI", key: (p) => String(p.ppi) },
  { label: "Storage / RAM", key: (p) => `${p.storageGb}GB / ${p.ramGb}GB (${p.storageSpeed})` },
  { label: "Battery", key: (p) => `${p.batteryMah} mAh · ${p.chargeWatt}W` },
  { label: "EU label endurance", key: (p) => formatEuEndurance(p.euBatteryEnduranceMinutes), raw: (p) => p.euBatteryEndurance },
  { label: "WiFi / BT / USB", key: (p) => `${p.wifi} · BT ${p.bluetooth} · USB ${p.usbSpeed}` },
  { label: "Stereo", key: (p) => (p.stereoSpeakers ? "Yes" : "No") },
  { label: "Back cameras", key: (p) => p.cameraBackText },
  { label: "Front camera", key: (p) => p.cameraFrontText },
  { label: "Price", key: (p) => `${p.currency} ${p.price} (${p.buyStore})` },
];

export function ComparePage() {
  const { query } = useLocation();
  const ids = (query.ids ?? "").split(",").filter(Boolean);
  const [mode, setMode] = useState<"full" | "diff">("full");
  const [mobileTab, setMobileTab] = useState(0);

  const { data: phones = [], isLoading } = useQuery({
    queryKey: ["compare", ids.join(",")],
    queryFn: () => api<ComparePhone[]>(`/phones/compare?ids=${ids.join(",")}`),
    enabled: ids.length >= 2,
  });

  const rows = useMemo(() => SPEC_ROWS, []);

  function rowIsEqual(row: (typeof SPEC_ROWS)[number]) {
    const values = phones.map((p) => row.key(p));
    return new Set(values).size <= 1;
  }

  const visibleRows = useMemo(() => {
    if (mode === "full") return rows;
    return rows;
  }, [rows, mode]);

  if (ids.length < 2) {
    return <div class="alert">Select at least 2 phones from the list to compare.</div>;
  }
  if (isLoading) return <div class="loading loading-spinner" />;
  if (phones.length < 2) return <div class="alert alert-warning">Could not load phones for comparison.</div>;

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap justify-between items-center gap-2">
        <h1 class="text-2xl font-semibold">Compare specs</h1>
        <div class="join">
          <button type="button" class={`btn btn-sm join-item ${mode === "full" ? "btn-active" : ""}`} onClick={() => setMode("full")}>Full</button>
          <button type="button" class={`btn btn-sm join-item ${mode === "diff" ? "btn-active" : ""}`} onClick={() => setMode("diff")}>Differences</button>
        </div>
      </div>

      <div class="md:hidden sticky top-16 z-20 bg-base-100 border-b border-base-300 -mx-4 px-4 py-2">
        <div class="tabs tabs-boxed tabs-sm w-full overflow-x-auto flex-nowrap">
          {phones.map((p, i) => (
            <button
              key={p.id}
              type="button"
              class={`tab whitespace-nowrap ${mobileTab === i ? "tab-active" : ""}`}
              onClick={() => setMobileTab(i)}
            >
              {p.brand} {p.model}
            </button>
          ))}
        </div>
      </div>

      <div class="md:hidden space-y-2">
        {visibleRows.map((row) => {
          const equal = rowIsEqual(row);
          return (
            <div
              key={row.label}
              class={`flex justify-between gap-4 border-b border-base-300 py-2 text-sm ${mode === "diff" && equal ? "opacity-40" : ""}`}
            >
              <span class="opacity-70 shrink-0">{row.label}</span>
              <span class="text-right">
                {row.label === "EU label endurance" ? (
                  <EuEnduranceLabel minutes={phones[mobileTab]!.euBatteryEnduranceMinutes} raw={phones[mobileTab]!.euBatteryEndurance} />
                ) : (
                  row.key(phones[mobileTab]!)
                )}
              </span>
            </div>
          );
        })}
        {phones[mobileTab]?.processorDetail?.benchmarks?.map((b) => (
          <div key={b.benchmarkTypeId} class="flex justify-between gap-4 border-b border-base-300 py-2 text-sm">
            <span class="opacity-70">
              {b.benchmarkType ? `${b.benchmarkType.name} ${b.benchmarkType.version}` : "Benchmark"}
            </span>
            <span class="font-mono-nums">{b.score}</span>
          </div>
        ))}
      </div>

      <div class="hidden md:block overflow-x-auto border border-base-300 rounded-lg bg-base-100">
        <table class="table table-sm">
          <thead>
            <tr>
              <th class="sticky left-0 bg-base-100 z-10">Spec</th>
              {phones.map((p) => (
                <th key={p.id} class="min-w-48 align-top">
                  <PhoneImage phone={p} className="w-16 h-24 mx-auto mb-2" />
                  <div class="font-semibold">{p.brand} {p.model}</div>
                  <div class="text-xs opacity-70">{p.storageGb}GB · {p.currency} {p.price}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => {
              const equal = rowIsEqual(row);
              return (
                <tr key={row.label} class={mode === "diff" && equal ? "opacity-40" : ""}>
                  <th class="sticky left-0 bg-base-100 font-medium whitespace-nowrap">{row.label}</th>
                  {phones.map((p) => (
                    <td key={p.id} class="text-sm align-top">
                      {row.label === "EU label endurance" ? (
                        <EuEnduranceLabel minutes={p.euBatteryEnduranceMinutes} raw={p.euBatteryEndurance} />
                      ) : (
                        row.key(p)
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
            {phones.some((p) => p.processorDetail?.benchmarks?.length) && (
              <>
                <tr><th colSpan={phones.length + 1} class="bg-base-200">Benchmarks</th></tr>
                {Array.from(new Set(phones.flatMap((p) => p.processorDetail?.benchmarks?.map((b) => `${b.benchmarkType?.name} ${b.benchmarkType?.version}`) ?? []))).map((label) => (
                  <tr key={label}>
                    <th class="sticky left-0 bg-base-100">{label}</th>
                    {phones.map((p) => {
                      const b = p.processorDetail?.benchmarks?.find((x) => `${x.benchmarkType?.name} ${x.benchmarkType?.version}` === label);
                      return <td key={p.id} class="font-mono-nums">{b ? b.score : "—"}</td>;
                    })}
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
