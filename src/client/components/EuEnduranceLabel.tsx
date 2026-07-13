import { formatEuEndurance } from "@shared/schema/endurance";

type Props = { minutes: number; raw?: string };

export function EuEnduranceLabel({ minutes, raw }: Props) {
  const display = formatEuEndurance(minutes);
  return (
    <span class="font-mono-nums" title={raw ?? display}>
      {display}
    </span>
  );
}
