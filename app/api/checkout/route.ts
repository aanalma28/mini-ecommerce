import { NextResponse, type NextRequest } from "next/server";

import { readJson, withApiError } from "@/lib/api/handler";
import { assertRateLimit } from "@/lib/api/rate-limit";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AppError } from "@/lib/errors";
import { getProductsByIds } from "@/lib/repositories/products";
import { getStoreById } from "@/lib/repositories/stores";
import { listOrdersByCheckoutToken } from "@/lib/repositories/orders";
import { getShippingRates } from "@/lib/shipping/rajaongkir";
import { broadcastDashboard } from "@/lib/realtime/broadcast";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { checkoutSchema } from "@/lib/validation/checkout";
import { buildOrderWhatsAppUrl } from "@/lib/whatsapp";
import type { Json } from "@/types/database";
import type { OrderWithStore } from "@/types/domain";

type StoreItem = { productId: string; quantity: number };

function checkoutResponse(token: string, orders: OrderWithStore[]) {
  return {
    checkoutToken: token,
    orders: orders.map((order) => {
      const whatsapp = buildOrderWhatsAppUrl(order);

      return {
        orderNumber: order.order_number,
        storeName: order.stores?.name ?? "Toko",
        storeSlug: order.stores?.slug ?? "",
        subtotal: order.subtotal,
        shippingCost: order.shipping_cost,
        shippingPending: order.shipping_pending,
        total: order.total,
        whatsappUrl: whatsapp?.url ?? null,
      };
    }),
  };
}

export async function POST(request: NextRequest) {
  return withApiError(async () => {
    assertSameOrigin(request);
    await assertRateLimit(request, { scope: "checkout", limit: 10, windowSeconds: 60 });
    const input = checkoutSchema.parse(await readJson(request));

    const existing = await listOrdersByCheckoutToken(input.checkoutToken);

    if (existing.length > 0) {
      return NextResponse.json(checkoutResponse(input.checkoutToken, existing));
    }

    const grouped = new Map<string, StoreItem[]>();

    for (const item of input.items) {
      const items = grouped.get(item.storeId) ?? [];
      const existing = items.find((entry) => entry.productId === item.productId);

      if (existing) {
        existing.quantity += item.quantity;

        if (existing.quantity > 99) {
          throw new AppError("VALIDATION_ERROR", "Jumlah produk melebihi batas.");
        }
      } else {
        items.push({ productId: item.productId, quantity: item.quantity });
      }

      grouped.set(item.storeId, items);
    }

    const shippingByStore = new Map(input.shipping.map((shipping) => [shipping.storeId, shipping]));

    if (grouped.size === 0 || grouped.size > 5) {
      throw new AppError("VALIDATION_ERROR", "Jumlah toko dalam checkout tidak valid.");
    }

    if (
      shippingByStore.size !== grouped.size ||
      [...grouped.keys()].some((storeId) => !shippingByStore.has(storeId))
    ) {
      throw new AppError("VALIDATION_ERROR", "Data ongkir untuk setiap toko wajib diisi.");
    }

    const stores = await Promise.all(
      [...grouped.keys()].map(async (storeId) => [storeId, await getStoreById(storeId)] as const),
    );
    const storeMap = new Map(stores);

    for (const [storeId, store] of storeMap) {
      if (!store || store.status !== "active") {
        throw new AppError("NOT_FOUND", `Toko ${storeId} tidak tersedia.`);
      }
    }

    const allProductIds = [...new Set(input.items.map((item) => item.productId))];
    const products = await getProductsByIds(allProductIds);
    const productMap = new Map(products.map((product) => [product.id, product]));
    const rpcStores: Json[] = [];

    for (const [storeId, items] of grouped) {
      const store = storeMap.get(storeId);

      if (!store) {
        throw new AppError("NOT_FOUND", "Toko tidak ditemukan.");
      }

      let weightGrams = 0;

      for (const item of items) {
        const product = productMap.get(item.productId);

        if (!product || product.store_id !== store.id || product.status !== "active") {
          throw new AppError(
            "CONFLICT",
            "Salah satu produk tidak tersedia atau bukan milik toko ini.",
          );
        }

        if (product.stock < item.quantity) {
          throw new AppError(
            "CONFLICT",
            `Stok ${product.name} tidak mencukupi. Tersisa ${product.stock}.`,
          );
        }

        weightGrams += product.weight_grams * item.quantity;
      }

      const requested = shippingByStore.get(storeId);
      let shipping = {
        courier: requested?.courier ?? "",
        service: requested?.service ?? "",
        etd: requested?.etd ?? "",
        cost: 0,
        pending: requested?.pending ?? true,
      };

      if (requested && !requested.pending) {
        const rates = await getShippingRates({
          originCityId: store.origin_city_id,
          originCity: store.origin_city,
          originProvince: store.origin_province,
          destinationCityId: input.address.destinationCityId,
          destinationCity: input.address.city,
          destinationProvince: input.address.province,
          weightGrams,
        });

        if (rates.rates.length > 0) {
          const selected =
            rates.rates.find(
              (rate) => rate.courier === requested.courier && rate.service === requested.service,
            ) ?? rates.rates[0];

          shipping = {
            courier: selected.courier,
            service: selected.service,
            etd: selected.etd,
            cost: selected.cost,
            pending: false,
          };
        }
      }

      rpcStores.push({
        store_id: storeId,
        shipping_courier: shipping.courier || null,
        shipping_service: shipping.service || null,
        shipping_etd: shipping.etd || null,
        shipping_cost: shipping.cost,
        shipping_pending: shipping.pending,
        items: items.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
        })),
      });
    }

    const supabase = createSupabaseServiceClient();
    const payload: Json = {
      checkout_token: input.checkoutToken,
      session_id: input.sessionId ?? null,
      customer: {
        name: input.customer.name,
        email: input.customer.email,
        phone: input.customer.phone,
        postal_code: input.address.postalCode,
        address_line: input.address.addressLine,
        village: input.address.village,
        district: input.address.district,
        city: input.address.city,
        province: input.address.province,
        notes: input.address.notes ?? null,
      },
      stores: rpcStores,
    };
    const { error } = await supabase.rpc("create_checkout", {
      p_payload: payload,
    });

    if (error) {
      if (error.code === "P0002") {
        throw new AppError("CONFLICT", "Salah satu toko sudah tidak tersedia.");
      }

      if (error.code === "P0003") {
        throw new AppError("CONFLICT", "Stok salah satu produk tidak mencukupi.");
      }

      if (error.code === "P0004" || error.code === "P0005") {
        throw new AppError("VALIDATION_ERROR", "Data checkout tidak valid.");
      }

      throw new AppError("INTERNAL", "Gagal membuat pesanan.");
    }

    const orders = await listOrdersByCheckoutToken(input.checkoutToken);
    await broadcastDashboard({
      storeIds: [...grouped.keys()],
      platform: true,
    });

    return NextResponse.json(checkoutResponse(input.checkoutToken, orders));
  });
}
