import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table";
import { useMemo, useState } from "preact/hooks";
import { Link } from "./Link";
import type { Phone } from "../lib/api";
import { COLUMN_LABELS } from "../lib/api";
import { PhoneImage } from "./PhoneImage";
import { IpRatingInfo } from "./IpRatingInfo";
import { EuEnduranceLabel } from "./EuEnduranceLabel";
import { formatDateDdMmYyyy } from "@shared/schema/dates";
import { formatEuEndurance } from "@shared/schema/endurance";

function cellValue(phone: Phone, col: string): string {
  switch (col) {
    case "processor":
      return phone.processor?.displayName ?? "—";
    case "screenInches":
      return `${phone.screenInches}"`;
    case "price":
      return `${phone.currency} ${phone.price}`;
    case "releasedOn":
      return formatDateDdMmYyyy(phone.releasedOn);
    case "euBatteryEndurance":
      return formatEuEndurance(phone.euBatteryEnduranceMinutes);
    case "aggregateScore":
      return phone.aggregateScore == null ? "—" : String(Math.round(phone.aggregateScore));
  }
  const v = (phone as Record<string, unknown>)[col];
  if (v === undefined || v === null) return "—";
  return String(v);
}

type Props = {
  phones: Phone[];
  visibleColumnIds: string[];
  selected: Set<string>;
  onToggleSelect: (id: string) => void;
  benchmarkColumns?: { id: string; label: string }[];
  customFieldColumns?: { id: string; label: string; type: string }[];
};

export function PhonesTable({
  phones,
  visibleColumnIds,
  selected,
  onToggleSelect,
  benchmarkColumns = [],
  customFieldColumns = [],
}: Props) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "brand", desc: false }]);

  const columnVisibility = useMemo(() => {
    const vis: VisibilityState = {};
    const allIds = [
      ...visibleColumnIds.filter((c) => c !== "actions"),
      ...benchmarkColumns.map((b) => `bench_${b.id}`),
      ...customFieldColumns.map((f) => `custom_${f.id}`),
    ];
    for (const id of allIds) {
      vis[id] =
        visibleColumnIds.includes(id) || id.startsWith("bench_") || id.startsWith("custom_");
    }
    return vis;
  }, [visibleColumnIds, benchmarkColumns, customFieldColumns]);

  const columns = useMemo<ColumnDef<Phone>[]>(() => {
    const defs: ColumnDef<Phone>[] = visibleColumnIds
      .filter((id) => id !== "actions")
      .map((id) => ({
        id,
        accessorKey: id,
        header: COLUMN_LABELS[id] ?? customFieldColumns.find((f) => `custom_${f.id}` === id)?.label ?? id,
        cell: ({ row }) => {
          if (id === "brand") {
            const phone = row.original;
            return (
              <span class="flex items-center gap-2">
                <PhoneImage phone={phone} className="w-8 h-10" />
                {phone.brand}
                {!phone.isBase && phone.variantGroupId && (
                  <span class="badge badge-xs">variant</span>
                )}
              </span>
            );
          }
          if (id === "ipRating") {
            const code = row.original.ipRating;
            return code ? <IpRatingInfo code={code} /> : <span>—</span>;
          }
          if (id === "euBatteryEndurance") {
            const phone = row.original;
            return (
              <EuEnduranceLabel minutes={phone.euBatteryEnduranceMinutes} raw={phone.euBatteryEndurance} />
            );
          }
          if (id.startsWith("custom_")) {
            const fieldId = id.replace("custom_", "");
            const val = row.original.customValues?.[fieldId];
            if (val === undefined) return <span>—</span>;
            return <span class="font-mono-nums">{String(val)}</span>;
          }
          return <span class="font-mono-nums">{cellValue(row.original, id)}</span>;
        },
        sortingFn: (a, b) => {
          if (id === "price") return a.original.price - b.original.price;
          if (id === "storageGb" || id === "ramGb" || id === "screenInches")
            return Number((a.original as Record<string, number>)[id]) - Number((b.original as Record<string, number>)[id]);
          return cellValue(a.original, id).localeCompare(cellValue(b.original, id), undefined, {
            numeric: true,
          });
        },
      }));

    for (const bench of benchmarkColumns) {
      defs.push({
        id: `bench_${bench.id}`,
        header: bench.label,
        cell: ({ row }) => {
          const score = row.original.benchmarkScores?.[bench.id];
          return (
            <span class="font-mono-nums text-base-content/80">
              {score === undefined ? "—" : score}
            </span>
          );
        },
        sortingFn: (a, b) => {
          const av = a.original.benchmarkScores?.[bench.id] ?? -1;
          const bv = b.original.benchmarkScores?.[bench.id] ?? -1;
          if (av < 0 && bv < 0) return 0;
          if (av < 0) return 1;
          if (bv < 0) return -1;
          return av - bv;
        },
      });
    }

    for (const field of customFieldColumns) {
      defs.push({
        id: `custom_${field.id}`,
        header: field.label,
        cell: ({ row }) => {
          const val = row.original.customValues?.[field.id];
          if (val === undefined) return <span>—</span>;
          return <span class="font-mono-nums">{String(val)}</span>;
        },
      });
    }

    if (visibleColumnIds.includes("actions")) {
      defs.push({
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => (
          <Link href={`/phones/${row.original.id}/edit`} class="btn btn-ghost btn-xs">
            Edit
          </Link>
        ),
      });
    }

    return defs;
  }, [visibleColumnIds, benchmarkColumns, customFieldColumns]);

  const table = useReactTable({
    data: phones,
    columns,
    state: { sorting, columnVisibility },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div class="overflow-x-auto border border-base-300 rounded-lg bg-base-100">
      <table class="table table-sm table-pin-rows">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              <th class="w-8" />
              {hg.headers.map((header) => (
                <th
                  key={header.id}
                  class={`whitespace-nowrap ${header.column.getCanSort() ? "cursor-pointer select-none" : ""}`}
                  onClick={header.column.getToggleSortingHandler()}
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                  {{
                    asc: " ↑",
                    desc: " ↓",
                  }[header.column.getIsSorted() as string] ?? null}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} class="hover">
              <td>
                <input
                  type="checkbox"
                  class="checkbox checkbox-sm"
                  checked={selected.has(row.original.id)}
                  onChange={() => onToggleSelect(row.original.id)}
                />
              </td>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} class="whitespace-nowrap text-sm align-middle">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
