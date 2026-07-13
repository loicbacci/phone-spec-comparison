import { z } from "zod";

const ddMmYyyyRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;

export function parseDateDdMmYyyy(input: string): string {
  const match = input.match(ddMmYyyyRegex);
  if (!match) throw new Error(`Invalid date format: ${input}. Use DD/MM/YYYY`);
  const [, dd, mm, yyyy] = match;
  const day = Number(dd);
  const month = Number(mm);
  const year = Number(yyyy);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`Invalid date: ${input}`);
  }
  return date.toISOString().slice(0, 10);
}

export function formatDateDdMmYyyy(isoDate: string): string {
  const [yyyy, mm, dd] = isoDate.split("-");
  return `${dd}/${mm}/${yyyy}`;
}

export const dateDdMmYyyySchema = z
  .string()
  .regex(ddMmYyyyRegex, "Use DD/MM/YYYY")
  .transform(parseDateDdMmYyyy);

export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
