import { z } from "zod";

import { emailSchema, phoneSchema, postalCodeSchema, uuidSchema } from "./common";

export const checkoutCustomerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  email: emailSchema,
  phone: phoneSchema,
});

export const checkoutAddressSchema = z.object({
  postalCode: postalCodeSchema,
  addressLine: z.string().trim().min(5, "Alamat minimal 5 karakter").max(300),
  village: z.string().trim().min(1, "Kelurahan wajib diisi").max(100),
  district: z.string().trim().min(1, "Kecamatan wajib diisi").max(100),
  city: z.string().trim().min(1, "Kota wajib diisi").max(100),
  province: z.string().trim().min(1, "Provinsi wajib diisi").max(100),
  destinationCityId: z.string().trim().max(30).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const checkoutItemSchema = z.object({
  productId: uuidSchema,
  storeId: uuidSchema,
  quantity: z.coerce.number().int().min(1).max(99),
});

export const checkoutShippingSchema = z.object({
  storeId: uuidSchema,
  courier: z.string().trim().max(30).optional(),
  service: z.string().trim().max(50).optional(),
  etd: z.string().trim().max(50).nullable().optional(),
  cost: z.coerce.number().finite().nonnegative(),
  pending: z.boolean(),
});

export const checkoutSchema = z.object({
  checkoutToken: uuidSchema,
  sessionId: uuidSchema.optional(),
  customer: checkoutCustomerSchema,
  address: checkoutAddressSchema,
  items: z.array(checkoutItemSchema).min(1).max(20),
  shipping: z.array(checkoutShippingSchema).min(1).max(5),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckoutCustomer = z.infer<typeof checkoutCustomerSchema>;
export type CheckoutAddress = z.infer<typeof checkoutAddressSchema>;

export const shippingRateRequestSchema = z.object({
  storeId: uuidSchema,
  destinationPostalCode: postalCodeSchema,
  destinationVillage: z.string().trim().max(100).optional(),
  destinationDistrict: z.string().trim().max(100).optional(),
  destinationCityId: z.string().trim().max(30).optional(),
  destinationCity: z.string().trim().max(100).optional(),
  destinationProvince: z.string().trim().max(100).optional(),
  items: z
    .array(
      z.object({
        productId: uuidSchema,
        quantity: z.coerce.number().int().min(1).max(99),
      }),
    )
    .min(1)
    .max(20),
});

export type ShippingRateRequest = z.infer<typeof shippingRateRequestSchema>;

export type ShippingRateOption = {
  courier: string;
  courierName: string;
  service: string;
  description: string;
  cost: number;
  etd: string;
};

export type CheckoutOrderResult = {
  orderNumber: string;
  storeName: string;
  storeSlug: string;
  subtotal: number;
  shippingCost: number;
  shippingPending: boolean;
  total: number;
  whatsappUrl: string | null;
};
