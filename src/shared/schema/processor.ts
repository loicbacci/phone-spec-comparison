import { z } from "zod";
import { processorVendorValues } from "./enums.js";
import { dateDdMmYyyySchema } from "./dates.js";

export const processorIdentitySchema = z.object({
  brand: z.enum(processorVendorValues),
  name: z.string().min(1),
});

export const processorCpuSchema = z.object({
  maxClockMhz: z.coerce.number().int().positive(),
  cores: z.coerce.number().int().positive(),
  threads: z.coerce.number().int().positive(),
});

export const processorDetailsSchema = z.object({
  coreDetails: z.string().min(1),
  gpu: z.string().min(1),
});

export const processorAnnouncedSchema = z.object({
  announcedOn: dateDdMmYyyySchema,
});

export const processorCreateSchema = processorIdentitySchema
  .merge(processorCpuSchema)
  .merge(processorDetailsSchema)
  .merge(processorAnnouncedSchema);

export type ProcessorCreateInput = z.infer<typeof processorCreateSchema>;

export const processorUpdateSchema = processorCreateSchema.partial();
