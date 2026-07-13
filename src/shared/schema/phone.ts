import { z } from "zod";
import { currencyValues, osValues, wifiValues } from "./enums.js";
import { dateDdMmYyyySchema } from "./dates.js";
import { euEnduranceSchema } from "./endurance.js";

export const phoneIdentitySchema = z.object({
  brand: z.string().min(1),
  model: z.string().min(1),
  releasedOn: dateDdMmYyyySchema,
  weightG: z.coerce.number().int().positive(),
  ipRating: z.string().min(1),
  os: z.enum(osValues),
  processorId: z.string().min(1),
});

export const phoneDisplaySchema = z.object({
  refreshHz: z.coerce.number().int().positive(),
  screenInches: z.coerce.number().positive(),
  resolutionW: z.coerce.number().int().positive(),
  resolutionH: z.coerce.number().int().positive(),
});

export const phoneMemorySchema = z.object({
  storageGb: z.coerce.number().int().positive(),
  ramGb: z.coerce.number().int().positive(),
  storageSpeed: z.string().min(1),
});

export const phoneBatterySchema = z.object({
  batteryMah: z.coerce.number().int().positive(),
  chargeWatt: z.coerce.number().int().positive(),
  euBatteryEndurance: z.string().transform((val) => euEnduranceSchema.parse(val)),
});

export const phoneConnectivitySchema = z.object({
  stereoSpeakers: z.coerce.boolean(),
  wifi: z.enum(wifiValues),
  bluetooth: z.string().min(1),
  usbSpeed: z.string().min(1),
});

export const phoneCamerasSchema = z.object({
  cameraBackText: z.string().min(1),
  cameraFrontText: z.string().min(1),
});

export const phoneBuySchema = z.object({
  price: z.coerce.number().positive(),
  currency: z.enum(currencyValues).default("CHF"),
  buyUrl: z.string().url(),
  buyStore: z.string().min(1),
});

export const phoneImageSchema = z.object({
  imageOriginalUrl: z.string().url().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const phoneCreateSchema = phoneIdentitySchema
  .merge(phoneDisplaySchema)
  .merge(phoneMemorySchema)
  .merge(phoneBatterySchema)
  .merge(phoneConnectivitySchema)
  .merge(phoneCamerasSchema)
  .merge(phoneBuySchema)
  .merge(phoneImageSchema);

export type PhoneCreateInput = z.infer<typeof phoneCreateSchema>;

export const phoneUpdateSchema = phoneCreateSchema.partial();

export const variantCreateSchema = z.object({
  variantGroupId: z.string().min(1),
  variantSortOrder: z.coerce.number().int().nonnegative(),
  overrides: phoneCreateSchema.partial(),
});
