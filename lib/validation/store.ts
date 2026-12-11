import { z } from "zod";

import { emailSchema, passwordSchema, phoneSchema, postalCodeSchema, slugSchema } from "./common";

export const registerSellerSchema = z.object({
  fullName: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  email: emailSchema,
  password: passwordSchema,
  storeName: z.string().trim().min(2, "Nama toko minimal 2 karakter").max(100),
  storeSlug: slugSchema.optional(),
  whatsappNumber: phoneSchema,
  originCityId: z.string().trim().max(30).optional(),
  originCity: z.string().trim().min(1).max(100).optional(),
  originProvince: z.string().trim().min(1).max(100).optional(),
  originPostalCode: postalCodeSchema.optional(),
  originAddress: z.string().trim().max(300).optional(),
});

export type RegisterSellerInput = z.infer<typeof registerSellerSchema>;

export const storeSettingsSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: slugSchema,
  tagline: z.string().trim().max(160).optional(),
  description: z.string().trim().max(5_000).optional(),
  logoUrl: z.url("URL logo tidak valid").optional(),
  whatsappNumber: phoneSchema,
  originAddress: z.string().trim().max(300).optional(),
  originPostalCode: postalCodeSchema.optional(),
  originCity: z.string().trim().min(1).max(100).optional(),
  originCityId: z.string().trim().max(30).optional(),
  originProvince: z.string().trim().min(1).max(100).optional(),
  lowStockThreshold: z.coerce.number().int().min(0).max(10_000).default(5),
});

export type StoreSettingsInput = z.infer<typeof storeSettingsSchema>;

export const storeStatusSchema = z.enum(["pending", "active", "suspended"]);

export const storeListQuerySchema = z.object({
  status: storeStatusSchema.optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
});

export const setStoreStatusSchema = z.object({
  status: storeStatusSchema,
  rejectionReason: z.string().trim().max(500).optional(),
});
