import { useQuery } from "@tanstack/react-query";
import { useState } from "preact/hooks";
import { Link } from "../components/Link";
import { api, type Processor } from "../lib/api";
import { processorVendorLabels } from "@shared/schema/enums";
import { groupByBrand } from "@shared/lib/resolvePhone";
import { formatDateDdMmYyyy } from "@shared/schema/dates";

export function ProcessorsPage() {
  const [filter, setFilter] = useState("");
  const { data: processors = [], isLoading } = useQuery({
    queryKey: ["processors"],
    queryFn: () => api<Processor[]>("/processors"),
  });

  const filtered = processors.filter(
    (p) =>
      !filter ||
      p.displayName.toLowerCase().includes(filter.toLowerCase()) ||
      p.name.toLowerCase().includes(filter.toLowerCase()),
  );

  const groups = groupByBrand(filtered, processorVendorLabels);

  if (isLoading) return <div class="loading loading-spinner" />;

  return (
    <div class="space-y-4">
      <div class="flex flex-wrap gap-2 justify-between items-center">
        <h1 class="text-2xl font-semibold">Chipsets</h1>
        <div class="flex gap-2">
          <input class="input input-bordered input-sm" placeholder="Filter chipsets" value={filter} onInput={(e) => setFilter((e.target as HTMLInputElement).value)} />
          <Link href="/processors/new" class="btn btn-sm btn-primary">Add chipset</Link>
        </div>
      </div>
      <div class="overflow-x-auto border border-base-300 rounded-lg bg-base-100">
        <table class="table table-sm">
          <thead>
            <tr>
              <th>Vendor</th>
              <th>Name</th>
              <th>Cores</th>
              <th>Clock</th>
              <th>Announced</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {groups.flatMap((g) =>
              g.items.map((p) => (
                <tr key={p.id}>
                  <td>{g.label}</td>
                  <td><Link href={`/processors/${p.id}`} class="link link-hover">{p.name}</Link></td>
                  <td class="font-mono-nums">{p.cores}</td>
                  <td class="font-mono-nums">{p.maxClockMhz} MHz</td>
                  <td>{formatDateDdMmYyyy(p.announcedOn)}</td>
                  <td><Link href={`/processors/${p.id}/edit`} class="btn btn-ghost btn-xs">Edit</Link></td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
