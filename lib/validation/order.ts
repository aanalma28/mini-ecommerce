import { z } from "zod";

import { paginationFields, searchTermSchema, uuidSchema } from "./common";

export const orderStatusSchema = z.enum([
  "pending",
  "whatsapp_sent",
  "confirmed",
  "processing",
  "shipped",
  "completed",
  "cancelled",
]);

export const orderStatusUpdateSchema = z.object({
  status: orderStatusSchema,
});

export type OrderStatusUpdateInput = z.infer<typeof orderStatusUpdateSchema>;

export const orderListQuerySchema = z.object({
  storeId: uuidSchema.optional(),
  status: orderStatusSchema.optional(),
  q: searchTermSchema,
  ...paginationFields,
});

export type OrderListQuery = z.infer<typeof orderListQuerySchema>;
