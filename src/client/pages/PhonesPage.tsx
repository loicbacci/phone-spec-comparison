import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useMemo } from "preact/hooks";
import { useLocation } from "preact-iso";
import { Link } from "../components/Link";
import {
  api,
  type Phone,
  type UserPreferences,
  type BenchmarkType,
  type FilterProfile,
  type CustomFieldDef,
  COLUMN_LABELS,
} from "../lib/api";
import { PhonesTable } from "../components/PhonesTable";
import { PhoneImage } from "../components/PhoneImage";

export function PhonesPage() {
  const { route } = useLocation();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [benchmarkFloors, setBenchmarkFloors] = useState<
    { benchmarkTypeId: string; minScore: string }[]
  >([]);
  const [profileName, setProfileName] = useState("");
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

  const { data: prefs } = useQuery({
    queryKey: ["preferences"],
    queryFn: () => api<UserPreferences>("/me/preferences"),
  });

  const { data: benchTypes = [] } = useQuery({
    queryKey: ["benchmark-types"],
    queryFn: () => api<BenchmarkType[]>("/benchmark-types"),
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ["filter-profiles"],
    queryFn: () => api<FilterProfile[]>("/filter-profiles"),
  });

  const { data: customFields = [] } = useQuery({
    queryKey: ["custom-fields"],
    queryFn: () => api<CustomFieldDef[]>("/custom-fields"),
  });

  const floorsParam =
    benchmarkFloors.length > 0
      ? `&benchmarkFloors=${encodeURIComponent(JSON.stringify(
          benchmarkFloors
            .filter((f) => f.benchmarkTypeId && f.minScore)
            .map((f) => ({
              benchmarkTypeId: f.benchmarkTypeId,
              minScore: Number(f.minScore),
            })),
        ))}`
      : "";

  const { data, isLoading } = useQuery({
    queryKey: ["phones", search, prefs?.groupVariants, benchmarkFloors],
    queryFn: () =>
      api<{ phones: Phone[]; hiddenByBenchmarks: number }>(
        `/phones?search=${encodeURIComponent(search)}&groupVariants=${prefs?.groupVariants ?? false}${floorsParam}`,
      ),
  });

  const columns = prefs?.visibleColumns ?? [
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

  const savePrefs = useMutation({
    mutationFn: (body: Partial<UserPreferences>) =>
      api("/me/preferences", { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["preferences"] }),
  });

  const saveProfile = useMutation({
    mutationFn: () =>
      api("/filter-profiles", {
        method: "POST",
        body: JSON.stringify({
          name: profileName,
          filtersJson: { search, benchmarkFloors },
          columnsJson: columns,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["filter-profiles"] });
      setProfileName("");
    },
  });

  const deleteProfile = useMutation({
    mutationFn: (id: string) => api(`/filter-profiles/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["filter-profiles"] });
      setActiveProfileId(null);
    },
  });

  const benchmarkColumns = useMemo(
    () =>
      benchTypes
        .filter((t) => columns.includes(`bench_${t.id}`))
        .map((t) => ({ id: t.id, label: `${t.name} ${t.version}` })),
    [benchTypes, columns],
  );

  const customFieldColumns = useMemo(
    () =>
      customFields
        .filter((f) => columns.includes(`custom_${f.id}`))
        .map((f) => ({ id: f.id, label: f.label, type: f.type })),
    [customFields, columns],
  );

  const phones = data?.phones ?? [];

  function toggleCol(col: string) {
    const next = columns.includes(col) ? columns.filter((c) => c !== col) : [...columns, col];
    if (!next.includes("model")) return;
    savePrefs.mutate({ visibleColumns: next });
  }

  function toggleSelect(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else if (next.size < 4) next.add(id);
    setSelected(next);
  }

  function applyProfile(profile: FilterProfile) {
    setActiveProfileId(profile.id);
    try {
      const filters = JSON.parse(profile.filtersJson) as { search?: string; benchmarkFloors?: typeof benchmarkFloors };
      if (filters.search != null) setSearch(filters.search);
      if (filters.benchmarkFloors) setBenchmarkFloors(filters.benchmarkFloors);
    } catch {
      /* ignore malformed */
    }
    if (profile.columnsJson) {
      try {
        const cols = JSON.parse(profile.columnsJson) as string[];
        if (cols.length > 0) savePrefs.mutate({ visibleColumns: cols });
      } catch {
        /* ignore */
      }
    }
  }

  if (isLoading) return <div class="loading loading-spinner" />;

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap gap-2 items-center justify-between">
        <h1 class="text-2xl font-semibold">Phones</h1>
        <div class="flex flex-wrap gap-2">
          <input
            class="input input-bordered input-sm w-48"
            placeholder="Search brand/model"
            value={search}
            onInput={(e) => setSearch((e.target as HTMLInputElement).value)}
          />
          <div class="dropdown dropdown-end">
            <button type="button" tabIndex={0} class="btn btn-sm btn-outline">
              Profiles
            </button>
            <div
              tabIndex={0}
              class="dropdown-content z-50 menu p-3 bg-base-100 border border-base-300 rounded-box shadow w-64"
            >
              {profiles.length === 0 && (
                <p class="text-xs opacity-60 px-1">No saved profiles yet.</p>
              )}
              {profiles.map((p) => (
                <div class="flex items-center gap-1" key={p.id}>
                  <button
                    type="button"
                    class={`btn btn-ghost btn-xs flex-1 justify-start ${activeProfileId === p.id ? "btn-active" : ""}`}
                    onClick={() => applyProfile(p)}
                  >
                    {p.name}
                  </button>
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs text-error"
                    aria-label={`Delete ${p.name}`}
                    onClick={() => deleteProfile.mutate(p.id)}
                  >
                    ×
                  </button>
                </div>
              ))}
              <div class="divider my-1" />
              <div class="flex gap-1">
                <input
                  class="input input-bordered input-xs flex-1"
                  placeholder="New profile"
                  value={profileName}
                  onInput={(e) => setProfileName((e.target as HTMLInputElement).value)}
                />
                <button
                  type="button"
                  class="btn btn-xs btn-primary"
                  disabled={!profileName.trim()}
                  onClick={() => saveProfile.mutate()}
                >
                  Save
                </button>
              </div>
            </div>
          </div>
          <div class="dropdown dropdown-end">
            <button type="button" tabIndex={0} class="btn btn-sm btn-outline">
              Columns
            </button>
            <div
              tabIndex={0}
              class="dropdown-content z-50 menu p-3 bg-base-100 border border-base-300 rounded-box shadow w-56 max-h-80 overflow-y-auto"
            >
              <p class="text-xs font-semibold opacity-60 px-1">Specs</p>
              {Object.entries(COLUMN_LABELS).map(([key, label]) => (
                <label class="label cursor-pointer justify-start gap-2 py-1" key={key}>
                  <input
                    type="checkbox"
                    class="checkbox checkbox-sm"
                    checked={columns.includes(key)}
                    onChange={() => toggleCol(key)}
                    disabled={key === "model"}
                  />
                  <span class="label-text">{label}</span>
                </label>
              ))}
              {benchTypes.length > 0 && (
                <>
                  <p class="text-xs font-semibold opacity-60 px-1 mt-2">Benchmarks (sparse)</p>
                  {benchTypes.map((t) => {
                    const key = `bench_${t.id}`;
                    return (
                      <label class="label cursor-pointer justify-start gap-2 py-1" key={t.id}>
                        <input
                          type="checkbox"
                          class="checkbox checkbox-sm"
                          checked={columns.includes(key)}
                          onChange={() => toggleCol(key)}
                        />
                        <span class="label-text">
                          {t.name} {t.version}
                        </span>
                      </label>
                    );
                  })}
                </>
              )}
              {customFields.length > 0 && (
                <>
                  <p class="text-xs font-semibold opacity-60 px-1 mt-2">Custom fields</p>
                  {customFields.map((f) => {
                    const key = `custom_${f.id}`;
                    return (
                      <label class="label cursor-pointer justify-start gap-2 py-1" key={f.id}>
                        <input
                          type="checkbox"
                          class="checkbox checkbox-sm"
                          checked={columns.includes(key)}
                          onChange={() => toggleCol(key)}
                        />
                        <span class="label-text">{f.label}</span>
                      </label>
                    );
                  })}
                </>
              )}
              <button
                type="button"
                class="btn btn-xs mt-2"
                onClick={() =>
                  savePrefs.mutate({
                    visibleColumns: [
                      "brand",
                      "model",
                      "processor",
                      "storageGb",
                      "ramGb",
                      "screenInches",
                      "price",
                      "releasedOn",
                      "actions",
                    ],
                  })
                }
              >
                Reset defaults
              </button>
            </div>
          </div>
          {selected.size >= 2 && (
            <button
              type="button"
              class="btn btn-sm btn-secondary"
              onClick={() => route(`/compare?ids=${[...selected].join(",")}`)}
            >
              Compare ({selected.size})
            </button>
          )}
          <Link href="/phones/new" class="btn btn-sm btn-primary">
            Add phone
          </Link>
        </div>
      </div>

      <label class="label cursor-pointer justify-start gap-2 w-fit text-sm">
        <input
          type="checkbox"
          class="toggle toggle-sm"
          checked={prefs?.groupVariants ?? false}
          onChange={(e) =>
            savePrefs.mutate({ groupVariants: (e.target as HTMLInputElement).checked })
          }
        />
        <span>Group variants</span>
      </label>

      {benchmarkFloors.length > 0 && (
        <div class="flex flex-wrap gap-2 items-center text-sm">
          <span class="opacity-70">Any of:</span>
          {benchmarkFloors.map((f, i) => (
            <span key={i} class="badge badge-outline gap-1">
              {benchTypes.find((t) => t.id === f.benchmarkTypeId)?.name ?? "?"} ≥ {f.minScore}
              <button
                type="button"
                class="btn btn-ghost btn-xs"
                onClick={() => setBenchmarkFloors(benchmarkFloors.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {(data?.hiddenByBenchmarks ?? 0) > 0 && (
        <div class="alert alert-warning text-sm py-2">
          {data?.hiddenByBenchmarks} phones hidden — no score for any selected benchmark.{" "}
          <button type="button" class="link" onClick={() => setBenchmarkFloors([])}>
            Clear floors
          </button>
        </div>
      )}

      <details class="collapse collapse-arrow border border-base-300 bg-base-100 rounded-lg">
        <summary class="collapse-title text-sm font-medium min-h-0 py-3">
          Performance filters (OR)
        </summary>
        <div class="collapse-content space-y-2 pb-3">
          {benchTypes.map((t) => (
            <div key={t.id} class="flex flex-wrap gap-2 items-center">
              <span class="text-sm w-36">{t.name} {t.version}</span>
              <input
                class="input input-bordered input-xs w-24"
                placeholder="Min score"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const val = (e.target as HTMLInputElement).value;
                    if (val)
                      setBenchmarkFloors([
                        ...benchmarkFloors.filter((f) => f.benchmarkTypeId !== t.id),
                        { benchmarkTypeId: t.id, minScore: val },
                      ]);
                  }
                }}
              />
            </div>
          ))}
          {benchTypes.length === 0 && (
            <p class="text-sm opacity-70">
              Add benchmark types in <Link href="/settings" class="link">Settings</Link>.
            </p>
          )}
        </div>
      </details>

      {phones.length === 0 ? (
        <div class="alert">
          <span>
            No phones yet.{" "}
            <Link href="/phones/new" class="link">
              Add your first phone
            </Link>
          </span>
        </div>
      ) : (
        <>
          <div class="hidden md:block">
            <PhonesTable
              phones={phones}
              visibleColumnIds={columns}
              selected={selected}
              onToggleSelect={toggleSelect}
              benchmarkColumns={benchmarkColumns}
              customFieldColumns={customFieldColumns}
            />
          </div>

          <div class="md:hidden space-y-2">
            {phones.map((phone) => (
              <div key={phone.id} class="card bg-base-100 border border-base-300">
                <div class="card-body p-4 flex-row gap-3">
                  <input
                    type="checkbox"
                    class="checkbox checkbox-sm mt-2"
                    checked={selected.has(phone.id)}
                    onChange={() => toggleSelect(phone.id)}
                  />
                  <PhoneImage phone={phone} className="w-14 h-20 shrink-0" />
                  <div class="flex-1 min-w-0">
                    <div class="font-semibold">
                      {phone.brand} {phone.model}
                    </div>
                    <div class="text-sm opacity-70">
                      {phone.storageGb}GB · {phone.ramGb}GB · {phone.currency} {phone.price}
                    </div>
                    <div class="text-xs opacity-60">{phone.processor?.displayName}</div>
                    <Link href={`/phones/${phone.id}/edit`} class="btn btn-ghost btn-xs mt-2">
                      Edit
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
