import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "preact/hooks";
import { useRoute, useLocation } from "preact-iso";
import { api, type Processor } from "../lib/api";
import { processorVendorLabels, processorVendorValues } from "@shared/schema/enums";
import { groupByBrand } from "@shared/lib/resolvePhone";
import { formatDateDdMmYyyy } from "@shared/schema/dates";

const empty = {
  brand: "qualcomm" as const,
  name: "",
  maxClockMhz: "",
  cores: "",
  threads: "",
  coreDetails: "",
  gpu: "",
  announcedOn: "",
};

export function ProcessorFormPage() {
  const { params } = useRoute();
  const { route } = useLocation();
  const id = params.id as string | undefined;
  const isEdit = Boolean(id);
  const qc = useQueryClient();
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  const { data: existing } = useQuery({
    queryKey: ["processor", id],
    queryFn: () => api<Processor>(`/processors/${id}`),
    enabled: isEdit,
  });

  useEffect(() => {
    if (existing) {
      setForm({
        brand: existing.brand as typeof empty.brand,
        name: existing.name,
        maxClockMhz: String(existing.maxClockMhz),
        cores: String(existing.cores),
        threads: String(existing.threads),
        coreDetails: existing.coreDetails,
        gpu: existing.gpu,
        announcedOn: formatDateDdMmYyyy(existing.announcedOn),
      });
    }
  }, [existing]);

  const save = useMutation({
    mutationFn: async () => {
      const body = { ...form, maxClockMhz: Number(form.maxClockMhz), cores: Number(form.cores), threads: Number(form.threads) };
      if (isEdit) return api(`/processors/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      return api("/processors", { method: "POST", body: JSON.stringify(body) });
    },
    onSuccess: (data: Processor) => {
      qc.invalidateQueries({ queryKey: ["processors"] });
      route(isEdit ? `/processors/${id}` : `/processors/${data.id}`);
    },
    onError: (e) => setError(String(e)),
  });

  return (
    <form class="max-w-2xl space-y-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <h1 class="text-2xl font-semibold">{isEdit ? "Edit chipset" : "Add chipset"}</h1>
      {error && <div class="alert alert-error text-sm">{error}</div>}

      <fieldset class="fieldset border border-base-300 rounded-lg p-4">
        <legend class="fieldset-legend">Identity</legend>
        <label class="form-control"><span class="label-text">Vendor</span>
          <select class="select select-bordered" value={form.brand} onChange={(e) => setForm({ ...form, brand: (e.target as HTMLSelectElement).value as typeof form.brand })}>
            {processorVendorValues.map((v) => <option key={v} value={v}>{processorVendorLabels[v]}</option>)}
          </select>
        </label>
        <label class="form-control"><span class="label-text">Name (e.g. Snapdragon 7s Gen 3)</span>
          <input class="input input-bordered" value={form.name} onInput={(e) => setForm({ ...form, name: (e.target as HTMLInputElement).value })} required />
        </label>
      </fieldset>

      <fieldset class="fieldset border border-base-300 rounded-lg p-4">
        <legend class="fieldset-legend">CPU</legend>
        <div class="grid grid-cols-3 gap-3">
          <label class="form-control"><span class="label-text">Max clock (MHz)</span><input class="input input-bordered" type="number" value={form.maxClockMhz} onInput={(e) => setForm({ ...form, maxClockMhz: (e.target as HTMLInputElement).value })} required /></label>
          <label class="form-control"><span class="label-text">Cores</span><input class="input input-bordered" type="number" value={form.cores} onInput={(e) => setForm({ ...form, cores: (e.target as HTMLInputElement).value })} required /></label>
          <label class="form-control"><span class="label-text">Threads</span><input class="input input-bordered" type="number" value={form.threads} onInput={(e) => setForm({ ...form, threads: (e.target as HTMLInputElement).value })} required /></label>
        </div>
      </fieldset>

      <fieldset class="fieldset border border-base-300 rounded-lg p-4">
        <legend class="fieldset-legend">Details</legend>
        <label class="form-control"><span class="label-text">Core details</span><textarea class="textarea textarea-bordered font-mono text-sm" rows={3} value={form.coreDetails} onInput={(e) => setForm({ ...form, coreDetails: (e.target as HTMLTextAreaElement).value })} required /></label>
        <label class="form-control"><span class="label-text">GPU</span><input class="input input-bordered" value={form.gpu} onInput={(e) => setForm({ ...form, gpu: (e.target as HTMLInputElement).value })} required /></label>
      </fieldset>

      <fieldset class="fieldset border border-base-300 rounded-lg p-4">
        <legend class="fieldset-legend">Announced</legend>
        <label class="form-control"><span class="label-text">Date (DD/MM/YYYY)</span><input class="input input-bordered" placeholder="17/11/2023" value={form.announcedOn} onInput={(e) => setForm({ ...form, announcedOn: (e.target as HTMLInputElement).value })} required /></label>
      </fieldset>

      <button type="submit" class="btn btn-primary sticky bottom-4" disabled={save.isPending}>Save chipset</button>
    </form>
  );
}
