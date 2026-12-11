import { NextResponse, type NextRequest } from "next/server";

import { readJson, withApiError } from "@/lib/api/handler";
import { assertRateLimit } from "@/lib/api/rate-limit";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AppError } from "@/lib/errors";
import { getProductsByIds } from "@/lib/repositories/products";
import { getStoreById } from "@/lib/repositories/stores";
import { getShippingRates } from "@/lib/shipping/rajaongkir";
import { shippingRateRequestSchema } from "@/lib/validation/checkout";

export async function POST(request: NextRequest) {
  return withApiError(async () => {
    assertSameOrigin(request);
    await assertRateLimit(request, { scope: "shipping-rates", limit: 30, windowSeconds: 60 });
    const input = shippingRateRequestSchema.parse(await readJson(request));
    const store = await getStoreById(input.storeId);

    if (!store || store.status !== "active") {
      throw new AppError("NOT_FOUND", "Toko tidak tersedia.");
    }

    const products = await getProductsByIds(input.items.map((item) => item.productId));
    const productMap = new Map(products.map((product) => [product.id, product]));

    for (const item of input.items) {
      const product = productMap.get(item.productId);

      if (!product || product.store_id !== store.id) {
        throw new AppError("VALIDATION_ERROR", "Produk tidak sesuai dengan toko.");
      }
    }

    const weightGrams = input.items.reduce((total, item) => {
      const product = productMap.get(item.productId);
      return total + (product?.weight_grams ?? 0) * item.quantity;
    }, 0);

    const result = await getShippingRates({
      originCityId: store.origin_city_id,
      originCity: store.origin_city,
      originProvince: store.origin_province,
      destinationCityId: input.destinationCityId,
      destinationCity: input.destinationCity,
      destinationProvince: input.destinationProvince,
      weightGrams,
    });

    return NextResponse.json(result);
  });
}
