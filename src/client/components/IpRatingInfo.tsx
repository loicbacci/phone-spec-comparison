import { useState } from "preact/hooks";
import { explainIpRating } from "@shared/lib/ipRating";

type Props = { code: string };

export function IpRatingInfo({ code }: Props) {
  const [open, setOpen] = useState(false);
  const explanation = explainIpRating(code);

  return (
    <span class="inline-flex items-center gap-1">
      <span class="font-mono-nums">{code}</span>
      <span class="dropdown dropdown-end">
        <button
          type="button"
          tabIndex={0}
          class="btn btn-ghost btn-xs btn-circle"
          aria-label="IP rating info"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          i
        </button>
        {open && (
          <div
            tabIndex={0}
            class="dropdown-content z-50 card card-compact w-72 bg-base-100 shadow border border-base-300 p-3 text-sm"
          >
            <p>{explanation}</p>
            <button type="button" class="btn btn-ghost btn-xs mt-2" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        )}
      </span>
    </span>
  );
}
