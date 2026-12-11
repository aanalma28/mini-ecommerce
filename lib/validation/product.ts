import { z } from "zod";

import { paginationFields, searchTermSchema, slugSchema, uuidSchema } from "./common";

export const productStatusSchema = z.enum(["draft", "active", "archived"]);

const productFieldsSchema = z.object({
  name: z.string().trim().min(2, "Nama produk minimal 2 karakter").max(150),
  slug: slugSchema,
  categoryId: uuidSchema.nullable().optional(),
  description: z.string().trim().max(5_000).optional(),
  price: z.coerce.number().finite().nonnegative("Harga tidak boleh negatif"),
  compareAtPrice: z.coerce.number().finite().nonnegative().nullable().optional(),
  stock: z.coerce.number().int().min(0, "Stok tidak boleh negatif").max(1_000_000),
  weightGrams: z.coerce.number().int().min(0, "Berat tidak boleh negatif").max(1_000_000),
  status: productStatusSchema.default("active"),
  isFeatured: z.boolean().default(false),
});

export const productInputSchema = productFieldsSchema.refine(
  (value) => value.compareAtPrice == null || value.compareAtPrice >= value.price,
  {
    path: ["compareAtPrice"],
    message: "Harga coret tidak boleh lebih rendah dari harga jual",
  },
);

export type ProductInput = z.infer<typeof productFieldsSchema>;

export const productUpdateSchema = productFieldsSchema
  .omit({ status: true, isFeatured: true })
  .partial()
  .extend({
    status: productStatusSchema.optional(),
    isFeatured: z.boolean().optional(),
  });

export type ProductUpdateInput = z.infer<typeof productUpdateSchema>;

export const productListQuerySchema = z.object({
  q: searchTermSchema,
  storeId: uuidSchema.optional(),
  storeSlug: slugSchema.optional(),
  categoryId: uuidSchema.optional(),
  status: productStatusSchema.optional(),
  sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
  ...paginationFields,
});

export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export const cartEventSchema = z.object({
  storeId: uuidSchema,
  sessionId: uuidSchema,
  productId: uuidSchema.nullable().optional(),
  eventType: z.enum(["add", "update", "remove", "clear", "checkout_started", "checkout_completed"]),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
  unitPrice: z.coerce.number().finite().nonnegative().optional(),
  referrer: z.string().trim().max(500).optional(),
});

export type CartEventInput = z.infer<typeof cartEventSchema>;
