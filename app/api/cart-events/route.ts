import { NextResponse, type NextRequest } from "next/server";

import { readJson, withApiError } from "@/lib/api/handler";
import { assertRateLimit } from "@/lib/api/rate-limit";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AppError } from "@/lib/errors";
import { recordCartEvent } from "@/lib/repositories/cart-events";
import { getProductForStore } from "@/lib/repositories/products";
import { getStoreById } from "@/lib/repositories/stores";
import { broadcastDashboard } from "@/lib/realtime/broadcast";
import { cartEventSchema } from "@/lib/validation/product";

export async function POST(request: NextRequest) {
  return withApiError(async () => {
    assertSameOrigin(request);
    await assertRateLimit(request, { scope: "cart-events", limit: 120, windowSeconds: 60 });
    const input = cartEventSchema.parse(await readJson(request));
    const store = await getStoreById(input.storeId);

    if (!store || store.status !== "active") {
      throw new AppError("NOT_FOUND", "Toko tidak tersedia.");
    }

    if (input.productId) {
      const product = await getProductForStore(input.productId, store.id);

      if (!product) {
        throw new AppError("VALIDATION_ERROR", "Produk tidak sesuai dengan toko.");
      }
    }

    await recordCartEvent(input);
    await broadcastDashboard({ storeIds: [store.id], platform: true });

    return new NextResponse(null, { status: 204 });
  });
}
