import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useMemo } from "preact/hooks";
import { useRoute, useLocation } from "preact-iso";
import { Link } from "../components/Link";
import { api, type Processor, type Phone, type CustomFieldDef } from "../lib/api";
import { processorVendorLabels } from "@shared/schema/enums";
import { groupByBrand } from "@shared/lib/resolvePhone";
import { computePpi } from "@shared/lib/ppi";
import { formatDateDdMmYyyy } from "@shared/schema/dates";
import { IpRatingInfo } from "../components/IpRatingInfo";
import { PhoneImage } from "../components/PhoneImage";

const emptyPhone = {
  brand: "", model: "", releasedOn: "", weightG: "", ipRating: "", os: "android" as const,
  processorId: "", refreshHz: "", screenInches: "", resolutionW: "", resolutionH: "",
  storageGb: "", ramGb: "", storageSpeed: "", batteryMah: "", chargeWatt: "", euBatteryEndurance: "",
  stereoSpeakers: true, wifi: "wifi6" as const, bluetooth: "", usbSpeed: "",
  cameraBackText: "", cameraFrontText: "", price: "", currency: "CHF" as const,
  buyUrl: "", buyStore: "", notes: "",
};

const SECTIONS = [
  { id: "identity", label: "Identity" },
  { id: "display", label: "Display" },
  { id: "memory", label: "Memory" },
  { id: "battery", label: "Battery" },
  { id: "connectivity", label: "Connectivity" },
  { id: "cameras", label: "Cameras" },
  { id: "buy", label: "Buy" },
  { id: "image", label: "Image" },
  { id: "notes", label: "Notes" },
  { id: "custom", label: "Custom" },
];

export function PhoneFormPage() {
  const { params } = useRoute();
  const { route } = useLocation();
  const id = params.id as string | undefined;
  const isEdit = Boolean(id);
  const qc = useQueryClient();
  const [form, setForm] = useState(emptyPhone);
  const [chipFilter, setChipFilter] = useState("");
  const [error, setError] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageBusy, setImageBusy] = useState(false);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});

  const { data: processors = [] } = useQuery({
    queryKey: ["processors"],
    queryFn: () => api<Processor[]>("/processors"),
  });

  const { data: existing } = useQuery({
    queryKey: ["phone", id],
    queryFn: () => api<Phone>(`/phones/${id}`),
    enabled: isEdit,
  });

  const { data: fieldDefs = [] } = useQuery({
    queryKey: ["custom-fields"],
    queryFn: () => api<CustomFieldDef[]>("/custom-fields"),
  });

  const { data: customFieldData } = useQuery({
    queryKey: ["phone-custom", id],
    queryFn: () =>
      api<{ fields: CustomFieldDef[]; values: Record<string, number | boolean> }>(
        `/phones/${id}/custom-values`,
      ),
    enabled: isEdit,
  });

  useEffect(() => {
    if (customFieldData) {
      const vals: Record<string, string> = {};
      for (const f of customFieldData.fields) {
        const v = customFieldData.values[f.id];
        if (v !== undefined) vals[f.id] = String(v);
      }
      setCustomValues(vals);
    }
  }, [customFieldData]);

  useEffect(() => {
    if (existing) {
      setForm({
        brand: existing.brand, model: existing.model,
        releasedOn: formatDateDdMmYyyy(existing.releasedOn),
        weightG: String(existing.weightG), ipRating: existing.ipRating,
        os: existing.os as "android", processorId: existing.processorId,
        refreshHz: String(existing.refreshHz), screenInches: String(existing.screenInches),
        resolutionW: String(existing.resolutionW), resolutionH: String(existing.resolutionH),
        storageGb: String(existing.storageGb), ramGb: String(existing.ramGb),
        storageSpeed: existing.storageSpeed, batteryMah: String(existing.batteryMah),
        chargeWatt: String(existing.chargeWatt), euBatteryEndurance: existing.euBatteryEndurance,
        stereoSpeakers: existing.stereoSpeakers, wifi: existing.wifi as "wifi6",
        bluetooth: existing.bluetooth, usbSpeed: existing.usbSpeed,
        cameraBackText: existing.cameraBackText, cameraFrontText: existing.cameraFrontText,
        price: String(existing.price), currency: existing.currency as "CHF",
        buyUrl: existing.buyUrl, buyStore: existing.buyStore, notes: existing.notes ?? "",
      });
    }
  }, [existing]);

  const ppi = useMemo(() => {
    const w = Number(form.resolutionW), h = Number(form.resolutionH), inches = Number(form.screenInches);
    if (w > 0 && h > 0 && inches > 0) return computePpi(w, h, inches);
    return null;
  }, [form.resolutionW, form.resolutionH, form.screenInches]);

  const chipGroups = useMemo(() => {
    const f = processors.filter((p) => !chipFilter || p.displayName.toLowerCase().includes(chipFilter.toLowerCase()));
    return groupByBrand(f, processorVendorLabels);
  }, [processors, chipFilter]);

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        ...form,
        weightG: Number(form.weightG), refreshHz: Number(form.refreshHz),
        screenInches: Number(form.screenInches), resolutionW: Number(form.resolutionW),
        resolutionH: Number(form.resolutionH), storageGb: Number(form.storageGb),
        ramGb: Number(form.ramGb), batteryMah: Number(form.batteryMah),
        chargeWatt: Number(form.chargeWatt), price: Number(form.price),
        notes: form.notes || undefined,
      };
      const phone = isEdit
        ? await api<Phone>(`/phones/${id}`, { method: "PATCH", body: JSON.stringify(body) })
        : await api<Phone>("/phones", { method: "POST", body: JSON.stringify(body) });
      for (const f of fieldDefs) {
        const raw = customValues[f.id];
        if (raw === undefined || raw === "") continue;
        const value = f.type === "number" ? Number(raw) : raw === "true";
        await api(`/phones/${phone.id}/custom-values`, {
          method: "POST",
          body: JSON.stringify({ customFieldId: f.id, value }),
        });
      }
      return phone;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["phones"] }); route("/"); },
    onError: (e) => setError(String(e)),
  });

  const set = (key: keyof typeof form, val: string | boolean) => setForm({ ...form, [key]: val });

  async function uploadImage(file: File) {
    if (!id) return;
    setImageBusy(true);
    try {
      const res = await fetch(`/api/phones/${id}/image`, {
        method: "POST",
        credentials: "include",
        body: file,
      });
      if (!res.ok) throw new Error("Upload failed");
      qc.invalidateQueries({ queryKey: ["phone", id] });
    } catch (e) {
      setError(String(e));
    } finally {
      setImageBusy(false);
    }
  }

  async function uploadImageFromUrl() {
    if (!id || !imageUrl) return;
    setImageBusy(true);
    try {
      await api(`/phones/${id}/image`, {
        method: "POST",
        body: JSON.stringify({ url: imageUrl }),
      });
      setImageUrl("");
      qc.invalidateQueries({ queryKey: ["phone", id] });
    } catch (e) {
      setError(String(e));
    } finally {
      setImageBusy(false);
    }
  }

  return (
    <form class="max-w-3xl space-y-4 pb-20" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <h1 class="text-2xl font-semibold">{isEdit ? "Edit phone" : "Add phone"}</h1>
      {error && <div class="alert alert-error text-sm">{error}</div>}

      <nav class="flex flex-wrap gap-1 text-xs sticky top-16 z-10 bg-base-100 py-2 border-b border-base-300">
        {SECTIONS.filter((s) => s.id !== "image" || isEdit).map((s) => (
          <a key={s.id} href={`#${s.id}`} class="btn btn-ghost btn-xs">
            {s.label}
          </a>
        ))}
      </nav>

      <fieldset class="fieldset border border-base-300 rounded-lg p-4" id="identity">
        <legend class="fieldset-legend">Identity</legend>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label class="form-control"><span class="label-text">Brand</span><input class="input input-bordered" value={form.brand} onInput={(e) => set("brand", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">Model</span><input class="input input-bordered" value={form.model} onInput={(e) => set("model", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">Release (DD/MM/YYYY)</span><input class="input input-bordered" value={form.releasedOn} onInput={(e) => set("releasedOn", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">Weight (g)</span><input class="input input-bordered" type="number" value={form.weightG} onInput={(e) => set("weightG", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">IP rating</span>
            <div class="flex items-center gap-2">
              <input class="input input-bordered flex-1" value={form.ipRating} onInput={(e) => set("ipRating", (e.target as HTMLInputElement).value)} required />
              {form.ipRating && <IpRatingInfo code={form.ipRating} />}
            </div>
          </label>
          <label class="form-control"><span class="label-text">OS</span>
            <select class="select select-bordered" value={form.os} onChange={(e) => set("os", (e.target as HTMLSelectElement).value)}>
              <option value="android">Android</option><option value="ios">iOS</option>
            </select>
          </label>
        </div>
        <label class="form-control mt-3"><span class="label-text">Chipset <Link href="/processors" class="link text-xs">Manage chipsets</Link></span>
          <input class="input input-bordered input-sm mb-1" placeholder="Filter chipsets" value={chipFilter} onInput={(e) => setChipFilter((e.target as HTMLInputElement).value)} />
          <select class="select select-bordered" value={form.processorId} onChange={(e) => set("processorId", (e.target as HTMLSelectElement).value)} required>
            <option value="">Select chipset</option>
            {chipGroups.map((g) => (
              <optgroup label={g.label} key={g.brand}>
                {g.items.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      </fieldset>

      <fieldset class="fieldset border border-base-300 rounded-lg p-4" id="display">
        <legend class="fieldset-legend">Display</legend>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <label class="form-control"><span class="label-text">Hz</span><input class="input input-bordered" type="number" value={form.refreshHz} onInput={(e) => set("refreshHz", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">Size (in)</span><input class="input input-bordered" value={form.screenInches} onInput={(e) => set("screenInches", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">Width</span><input class="input input-bordered" type="number" value={form.resolutionW} onInput={(e) => set("resolutionW", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">Height</span><input class="input input-bordered" type="number" value={form.resolutionH} onInput={(e) => set("resolutionH", (e.target as HTMLInputElement).value)} required /></label>
        </div>
        <p class="text-sm mt-2">PPI: <span class="font-mono-nums">{ppi ?? "—"}</span></p>
      </fieldset>

      <fieldset class="fieldset border border-base-300 rounded-lg p-4" id="memory">
        <legend class="fieldset-legend">Memory</legend>
        <div class="grid grid-cols-3 gap-3">
          <label class="form-control"><span class="label-text">Storage (GB)</span><input class="input input-bordered" type="number" value={form.storageGb} onInput={(e) => set("storageGb", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">RAM (GB)</span><input class="input input-bordered" type="number" value={form.ramGb} onInput={(e) => set("ramGb", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">Storage speed</span><input class="input input-bordered" value={form.storageSpeed} onInput={(e) => set("storageSpeed", (e.target as HTMLInputElement).value)} required /></label>
        </div>
      </fieldset>

      <fieldset class="fieldset border border-base-300 rounded-lg p-4" id="battery">
        <legend class="fieldset-legend">Battery</legend>
        <div class="grid grid-cols-3 gap-3">
          <label class="form-control"><span class="label-text">Capacity (mAh)</span><input class="input input-bordered" type="number" value={form.batteryMah} onInput={(e) => set("batteryMah", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">Max charge (W)</span><input class="input input-bordered" type="number" value={form.chargeWatt} onInput={(e) => set("chargeWatt", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">EU label endurance</span><input class="input input-bordered" placeholder="43:56h" value={form.euBatteryEndurance} onInput={(e) => set("euBatteryEndurance", (e.target as HTMLInputElement).value)} required /></label>
        </div>
      </fieldset>

      <fieldset class="fieldset border border-base-300 rounded-lg p-4" id="connectivity">
        <legend class="fieldset-legend">Connectivity</legend>
        <div class="grid grid-cols-2 gap-3">
          <label class="label cursor-pointer gap-2"><input type="checkbox" class="checkbox" checked={form.stereoSpeakers} onChange={(e) => set("stereoSpeakers", (e.target as HTMLInputElement).checked)} /><span>Stereo speakers</span></label>
          <label class="form-control"><span class="label-text">WiFi</span>
            <select class="select select-bordered" value={form.wifi} onChange={(e) => set("wifi", (e.target as HTMLSelectElement).value)}>
              {["wifi5","wifi6","wifi6e","wifi7"].map((w) => <option key={w} value={w}>{w}</option>)}
            </select>
          </label>
          <label class="form-control"><span class="label-text">Bluetooth</span><input class="input input-bordered" value={form.bluetooth} onInput={(e) => set("bluetooth", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">USB speed</span><input class="input input-bordered" value={form.usbSpeed} onInput={(e) => set("usbSpeed", (e.target as HTMLInputElement).value)} required /></label>
        </div>
      </fieldset>

      <fieldset class="fieldset border border-base-300 rounded-lg p-4 collapse collapse-arrow" id="cameras">
        <input type="checkbox" />
        <legend class="collapse-title fieldset-legend">Cameras</legend>
        <div class="collapse-content space-y-3">
          <label class="form-control"><span class="label-text">Back cameras</span><textarea class="textarea textarea-bordered" value={form.cameraBackText} onInput={(e) => set("cameraBackText", (e.target as HTMLTextAreaElement).value)} required /></label>
          <label class="form-control"><span class="label-text">Front camera</span><textarea class="textarea textarea-bordered" value={form.cameraFrontText} onInput={(e) => set("cameraFrontText", (e.target as HTMLTextAreaElement).value)} required /></label>
        </div>
      </fieldset>

      <fieldset class="fieldset border border-base-300 rounded-lg p-4" id="buy">
        <legend class="fieldset-legend">Buy</legend>
        <div class="grid grid-cols-2 gap-3">
          <label class="form-control"><span class="label-text">Price</span><input class="input input-bordered" type="number" step="0.01" value={form.price} onInput={(e) => set("price", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control"><span class="label-text">Currency</span>
            <select class="select select-bordered" value={form.currency} onChange={(e) => set("currency", (e.target as HTMLSelectElement).value)}>
              {["CHF","EUR","USD","GBP"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label class="form-control col-span-2"><span class="label-text">Store</span><input class="input input-bordered" value={form.buyStore} onInput={(e) => set("buyStore", (e.target as HTMLInputElement).value)} required /></label>
          <label class="form-control col-span-2"><span class="label-text">Buy URL</span><input class="input input-bordered" type="url" value={form.buyUrl} onInput={(e) => set("buyUrl", (e.target as HTMLInputElement).value)} required /></label>
        </div>
      </fieldset>

      {isEdit && existing && (
        <fieldset class="fieldset border border-base-300 rounded-lg p-4" id="image">
          <legend class="fieldset-legend">Image</legend>
          <div class="flex flex-wrap items-start gap-4">
            <PhoneImage phone={existing} className="w-24 h-32" />
            <div class="space-y-2 flex-1 min-w-48">
              <label class="form-control">
                <span class="label-text">Upload file (WebP)</span>
                <input
                  type="file"
                  accept="image/*"
                  class="file-input file-input-bordered file-input-sm"
                  disabled={imageBusy}
                  onChange={(e) => {
                    const file = (e.target as HTMLInputElement).files?.[0];
                    if (file) void uploadImage(file);
                  }}
                />
              </label>
              <div class="flex gap-2">
                <input
                  class="input input-bordered input-sm flex-1"
                  placeholder="Image URL"
                  value={imageUrl}
                  onInput={(e) => setImageUrl((e.target as HTMLInputElement).value)}
                />
                <button type="button" class="btn btn-sm btn-outline" disabled={!imageUrl || imageBusy} onClick={() => void uploadImageFromUrl()}>
                  Fetch
                </button>
              </div>
            </div>
          </div>
        </fieldset>
      )}

      <fieldset class="fieldset border border-base-300 rounded-lg p-4" id="notes">
        <legend class="fieldset-legend">Notes (optional)</legend>
        <textarea
          class="textarea textarea-bordered w-full"
          rows={3}
          value={form.notes}
          onInput={(e) => set("notes", (e.target as HTMLTextAreaElement).value)}
        />
      </fieldset>

      {fieldDefs.length > 0 && (
        <fieldset class="fieldset border border-base-300 rounded-lg p-4" id="custom">
          <legend class="fieldset-legend">Custom fields</legend>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            {fieldDefs.map((f) => (
              <label class="form-control" key={f.id}>
                <span class="label-text">{f.label}</span>
                {f.type === "boolean" ? (
                  <input
                    type="checkbox"
                    class="checkbox"
                    checked={customValues[f.id] === "true"}
                    onChange={(e) =>
                      setCustomValues({ ...customValues, [f.id]: (e.target as HTMLInputElement).checked ? "true" : "false" })
                    }
                  />
                ) : (
                  <input
                    class="input input-bordered"
                    type="number"
                    value={customValues[f.id] ?? ""}
                    onInput={(e) =>
                      setCustomValues({ ...customValues, [f.id]: (e.target as HTMLInputElement).value })
                    }
                  />
                )}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <button type="submit" class="btn btn-primary w-full md:w-auto sticky bottom-4 z-20" disabled={save.isPending}>Save phone</button>
    </form>
  );
}
