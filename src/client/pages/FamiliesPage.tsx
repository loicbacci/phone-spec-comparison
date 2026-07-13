import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "preact/hooks";
import { Link } from "../components/Link";
import { api } from "../lib/api";

type Families = {
  withVariants: {
    group: { id: string; name: string | null };
    members: {
      id: string;
      brand: string;
      model: string;
      storageGb: number;
      variantSortOrder: number;
      isBase: boolean;
    }[];
  }[];
  noVariants: { id: string; brand: string; model: string; storageGb: number }[];
};

export function FamiliesPage() {
  const qc = useQueryClient();
  const [forms, setForms] = useState<Record<string, { sortOrder: string; storageGb: string; ramGb: string; price: string }>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["families"],
    queryFn: () => api<Families>("/phones/families"),
  });

  function getForm(groupId: string) {
    return forms[groupId] ?? { sortOrder: "1", storageGb: "", ramGb: "", price: "" };
  }

  function setFormField(groupId: string, key: string, value: string) {
    setForms({ ...forms, [groupId]: { ...getForm(groupId), [key]: value } });
  }

  async function createVariant(groupId: string) {
    const f = getForm(groupId);
    await api("/variants", {
      method: "POST",
      body: JSON.stringify({
        variantGroupId: groupId,
        variantSortOrder: Number(f.sortOrder),
        overrides: {
          storageGb: Number(f.storageGb),
          ramGb: Number(f.ramGb),
          price: Number(f.price),
        },
      }),
    });
    qc.invalidateQueries({ queryKey: ["families"] });
    qc.invalidateQueries({ queryKey: ["phones"] });
  }

  if (isLoading) return <div class="loading loading-spinner" />;

  return (
    <div class="space-y-8">
      <h1 class="text-2xl font-semibold">Phone variants</h1>

      <section>
        <h2 class="font-semibold mb-3">With variants</h2>
        {data?.withVariants.length === 0 ? (
          <p class="text-sm opacity-70">No variant families yet.</p>
        ) : (
          data?.withVariants.map((f) => (
            <div key={f.group.id} class="mb-6 border border-base-300 rounded-lg p-4 bg-base-100">
              <h3 class="font-medium mb-2">{f.group.name ?? "Family"}</h3>
              <ul class="space-y-1 text-sm">
                {[...f.members]
                  .sort((a, b) => a.variantSortOrder - b.variantSortOrder)
                  .map((m) => (
                    <li key={m.id} class="flex gap-2 flex-wrap">
                      <span class="badge badge-xs">{m.isBase ? "base" : "variant"}</span>
                      {m.brand} {m.model} — {m.storageGb}GB (order {m.variantSortOrder})
                      <Link href={`/phones/${m.id}/edit`} class="link text-xs">
                        Edit
                      </Link>
                    </li>
                  ))}
              </ul>
              <div class="flex flex-wrap gap-2 mt-3">
                <input
                  class="input input-bordered input-xs w-16"
                  placeholder="Order"
                  value={getForm(f.group.id).sortOrder}
                  onInput={(e) => setFormField(f.group.id, "sortOrder", (e.target as HTMLInputElement).value)}
                />
                <input
                  class="input input-bordered input-xs w-20"
                  placeholder="Storage GB"
                  value={getForm(f.group.id).storageGb}
                  onInput={(e) => setFormField(f.group.id, "storageGb", (e.target as HTMLInputElement).value)}
                />
                <input
                  class="input input-bordered input-xs w-16"
                  placeholder="RAM GB"
                  value={getForm(f.group.id).ramGb}
                  onInput={(e) => setFormField(f.group.id, "ramGb", (e.target as HTMLInputElement).value)}
                />
                <input
                  class="input input-bordered input-xs w-20"
                  placeholder="Price"
                  value={getForm(f.group.id).price}
                  onInput={(e) => setFormField(f.group.id, "price", (e.target as HTMLInputElement).value)}
                />
                <button type="button" class="btn btn-xs btn-primary" onClick={() => createVariant(f.group.id)}>
                  Add variant
                </button>
              </div>
            </div>
          ))
        )}
      </section>

      <section>
        <h2 class="font-semibold mb-3">No variants yet</h2>
        <ul class="space-y-2">
          {data?.noVariants.map((p) => (
            <li key={p.id} class="flex items-center gap-2 text-sm border border-base-300 rounded p-3 bg-base-100">
              <span>
                {p.brand} {p.model} — {p.storageGb}GB
              </span>
              <Link href={`/phones/${p.id}/edit`} class="link">
                Edit base
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
