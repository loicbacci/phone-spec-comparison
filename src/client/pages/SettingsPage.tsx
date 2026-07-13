import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "preact/hooks";
import { api, type BenchmarkType, type UserPreferences } from "../lib/api";

export function SettingsPage() {
  const qc = useQueryClient();
  const [benchForm, setBenchForm] = useState({ slug: "", name: "", version: "", category: "cpu" });
  const [fieldForm, setFieldForm] = useState({ key: "", label: "", type: "number" as "number" | "boolean" });
  const [profileName, setProfileName] = useState("");
  const [importRaw, setImportRaw] = useState("");
  const [importResult, setImportResult] = useState("");

  const { data: prefs } = useQuery({
    queryKey: ["preferences"],
    queryFn: () => api<UserPreferences>("/me/preferences"),
  });

  const { data: types = [] } = useQuery({
    queryKey: ["benchmark-types"],
    queryFn: () => api<BenchmarkType[]>("/benchmark-types"),
  });

  const { data: customFields = [] } = useQuery({
    queryKey: ["custom-fields"],
    queryFn: () => api<{ id: string; key: string; label: string; type: string }[]>("/custom-fields"),
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ["filter-profiles"],
    queryFn: () => api<{ id: string; name: string }[]>("/filter-profiles"),
  });

  const { data: providers = [] } = useQuery({
    queryKey: ["providers"],
    queryFn: () => api<{ id: string; name: string }[]>("/providers"),
  });

  const savePrefs = useMutation({
    mutationFn: (body: Partial<UserPreferences>) =>
      api("/me/preferences", { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["preferences"] }),
  });

  const addBench = useMutation({
    mutationFn: () => api("/benchmark-types", { method: "POST", body: JSON.stringify(benchForm) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["benchmark-types"] }),
  });

  const addField = useMutation({
    mutationFn: () => api("/custom-fields", { method: "POST", body: JSON.stringify(fieldForm) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["custom-fields"] }),
  });

  const saveProfile = useMutation({
    mutationFn: () =>
      api("/filter-profiles", {
        method: "POST",
        body: JSON.stringify({ name: profileName, filtersJson: {}, sortJson: {}, columnsJson: prefs?.visibleColumns }),
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["filter-profiles"] }); setProfileName(""); },
  });

  async function runImport() {
    const payload = await api("/providers/manual-paste/import", {
      method: "POST",
      body: JSON.stringify({ raw: importRaw }),
    });
    setImportResult(JSON.stringify(payload, null, 2));
  }

  const suite = prefs?.aggregateBenchmarkTypeIds ?? [];

  return (
    <div class="space-y-8 max-w-2xl">
      <h1 class="text-2xl font-semibold">Settings</h1>

      <section class="space-y-3">
        <h2 class="font-semibold">Display</h2>
        <label class="label cursor-pointer gap-2">
          <input type="checkbox" class="toggle" checked={prefs?.groupVariants} onChange={(e) => savePrefs.mutate({ groupVariants: (e.target as HTMLInputElement).checked })} />
          <span>Group variants in phone list</span>
        </label>
      </section>

      <section class="space-y-3">
        <h2 class="font-semibold">Aggregate score (all suites required)</h2>
        <p class="text-sm opacity-70">Phones show NA unless every selected benchmark has a score.</p>
        {types.map((t) => (
          <label class="label cursor-pointer justify-start gap-2" key={t.id}>
            <input
              type="checkbox"
              class="checkbox checkbox-sm"
              checked={suite.includes(t.id)}
              onChange={() => {
                const next = suite.includes(t.id) ? suite.filter((id) => id !== t.id) : [...suite, t.id];
                savePrefs.mutate({ aggregateBenchmarkTypeIds: next });
              }}
            />
            <span>{t.name} {t.version}</span>
          </label>
        ))}
      </section>

      <section class="space-y-3">
        <h2 class="font-semibold">Benchmark types</h2>
        <ul class="text-sm space-y-1">{types.map((t) => <li key={t.id}>{t.name} {t.version} ({t.slug})</li>)}</ul>
        <div class="flex flex-wrap gap-2">
          <input class="input input-bordered input-sm" placeholder="slug" value={benchForm.slug} onInput={(e) => setBenchForm({ ...benchForm, slug: (e.target as HTMLInputElement).value })} />
          <input class="input input-bordered input-sm" placeholder="name" value={benchForm.name} onInput={(e) => setBenchForm({ ...benchForm, name: (e.target as HTMLInputElement).value })} />
          <input class="input input-bordered input-sm" placeholder="version" value={benchForm.version} onInput={(e) => setBenchForm({ ...benchForm, version: (e.target as HTMLInputElement).value })} />
          <button type="button" class="btn btn-sm btn-primary" onClick={() => addBench.mutate()}>Add</button>
        </div>
      </section>

      <section class="space-y-3">
        <h2 class="font-semibold">Custom fields</h2>
        <ul class="text-sm">{customFields.map((f) => <li key={f.id}>{f.label} ({f.type})</li>)}</ul>
        <div class="flex flex-wrap gap-2">
          <input class="input input-bordered input-sm" placeholder="key" value={fieldForm.key} onInput={(e) => setFieldForm({ ...fieldForm, key: (e.target as HTMLInputElement).value })} />
          <input class="input input-bordered input-sm" placeholder="label" value={fieldForm.label} onInput={(e) => setFieldForm({ ...fieldForm, label: (e.target as HTMLInputElement).value })} />
          <select class="select select-bordered select-sm" value={fieldForm.type} onChange={(e) => setFieldForm({ ...fieldForm, type: (e.target as HTMLSelectElement).value as "number" | "boolean" })}>
            <option value="number">number</option><option value="boolean">boolean</option>
          </select>
          <button type="button" class="btn btn-sm btn-primary" onClick={() => addField.mutate()}>Add field</button>
        </div>
      </section>

      <section class="space-y-3">
        <h2 class="font-semibold">Filter profiles</h2>
        <ul class="text-sm">{profiles.map((p) => <li key={p.id}>{p.name}</li>)}</ul>
        <div class="flex gap-2">
          <input class="input input-bordered input-sm" placeholder="Profile name" value={profileName} onInput={(e) => setProfileName((e.target as HTMLInputElement).value)} />
          <button type="button" class="btn btn-sm btn-primary" onClick={() => saveProfile.mutate()}>Save profile</button>
        </div>
      </section>

      <section class="space-y-3">
        <h2 class="font-semibold">Import providers</h2>
        <p class="text-sm opacity-70">Available: {providers.map((p) => p.name).join(", ")}</p>
        <textarea class="textarea textarea-bordered w-full font-mono text-xs" rows={6} value={importRaw} onInput={(e) => setImportRaw((e.target as HTMLTextAreaElement).value)} placeholder='{"phonePartial":{...}}' />
        <button type="button" class="btn btn-sm btn-outline" onClick={runImport}>Parse Manual paste JSON</button>
        {importResult && <pre class="text-xs bg-base-200 p-3 rounded overflow-auto">{importResult}</pre>}
      </section>
    </div>
  );
}
