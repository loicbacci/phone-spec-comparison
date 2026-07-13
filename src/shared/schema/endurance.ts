import { z } from "zod";

const enduranceRegex = /^(\d+):(\d{2})h$/i;

export function parseEuEndurance(input: string): { display: string; minutes: number } {
  const trimmed = input.trim();
  const match = trimmed.match(enduranceRegex);
  if (!match) {
    throw new Error(`Invalid EU endurance format: ${input}. Use HH:MMh (e.g. 43:56h)`);
  }
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (mins >= 60) throw new Error(`Minutes must be < 60 in ${input}`);
  const minutes = hours * 60 + mins;
  return { display: `${hours}:${String(mins).padStart(2, "0")}h`, minutes };
}

export function formatEuEndurance(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export const euEnduranceSchema = z
  .string()
  .transform((val) => parseEuEndurance(val));
