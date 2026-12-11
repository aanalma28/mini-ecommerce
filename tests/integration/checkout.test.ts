import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { listOrdersByCheckoutToken, updateOrderStatus } from "@/lib/repositories/orders";
import { getServiceClient } from "./helpers/clients";
import {
  cleanupRun,
  createTestProduct,
  createTestSeller,
  makeRunId,
  type TestSeller,
} from "./helpers/fixtures";
import { integrationEnabled } from "./setup";
import type { Json } from "@/types/database";
import type { Product } from "@/types/domain";

const describeDb = integrationEnabled ? describe : describe.skip;

function payload(
  checkoutToken: string,
  entries: Array<{ seller: TestSeller; product: Product; quantity: number }>,
): Json {
  return {
    checkout_token: checkoutToken,
    session_id: randomUUID(),
    customer: {
      name: "Buyer Integration",
      email: "buyer-checkout@itest.local",
      phone: "628123456789",
      postal_code: "10110",
      address_line: "Jl. Checkout",
      village: "Gambir",
      district: "Gambir",
      city: "Jakarta Pusat",
      province: "DKI Jakarta",
      notes: "Tes checkout",
    },
    stores: entries.map(({ seller, product, quantity }) => ({
      store_id: seller.storeId,
      shipping_courier: "jne",
      shipping_service: "REG",
      shipping_etd: "2-3 hari",
      shipping_cost: 10000,
      shipping_pending: false,
      items: [{ product_id: product.id, quantity }],
    })),
  };
}

describeDb("create_checkout RPC", () => {
  const runId = makeRunId();
  let sellerA: TestSeller;
  let sellerB: TestSeller;
  let productA: Product;
  let productB: Product;

  beforeAll(async () => {
    sellerA = await createTestSeller(runId, "checkout-a");
    sellerB = await createTestSeller(runId, "checkout-b");
    productA = await createTestProduct(sellerA.storeId, {
      name: "Checkout A",
      slug: `${runId}-checkout-a`,
      price: 25000,
      stock: 10,
    });
    productB = await createTestProduct(sellerB.storeId, {
      name: "Checkout B",
      slug: `${runId}-checkout-b`,
      price: 30000,
      stock: 5,
    });
  });

  afterAll(async () => {
    await cleanupRun(runId);
  });

  it("membuat satu order per toko dan memotong stok", async () => {
    const token = randomUUID();
    const supabase = getServiceClient();
    const { data, error } = await supabase.rpc("create_checkout", {
      p_payload: payload(token, [
        { seller: sellerA, product: productA, quantity: 2 },
        { seller: sellerB, product: productB, quantity: 1 },
      ]),
    });

    expect(error).toBeNull();
    const result = data as unknown as Array<{ order_number: string; total: number }>;
    expect(result).toHaveLength(2);

    const orders = await listOrdersByCheckoutToken(token);
    expect(orders).toHaveLength(2);
    expect(orders.every((order) => order.order_items.length === 1)).toBe(true);
    expect(orders[0]?.total).toBe(60000);
    expect(orders[1]?.total).toBe(40000);

    const { data: stocks } = await supabase
      .from("products")
      .select("id,stock")
      .in("id", [productA.id, productB.id]);
    expect(stocks?.find((row) => row.id === productA.id)?.stock).toBe(8);
    expect(stocks?.find((row) => row.id === productB.id)?.stock).toBe(4);

    const { count: eventCount } = await supabase
      .from("cart_events")
      .select("id", { count: "exact", head: true })
      .in("store_id", [sellerA.storeId, sellerB.storeId])
      .eq("event_type", "checkout_completed");
    expect(eventCount).toBe(2);
  });

  it("idempoten untuk checkout_token yang sama", async () => {
    const token = randomUUID();
    const supabase = getServiceClient();
    const first = await supabase.rpc("create_checkout", {
      p_payload: payload(token, [{ seller: sellerA, product: productA, quantity: 1 }]),
    });
    expect(first.error).toBeNull();

    const second = await supabase.rpc("create_checkout", {
      p_payload: payload(token, [{ seller: sellerA, product: productA, quantity: 1 }]),
    });
    expect(second.error).toBeNull();

    const firstResult = first.data as unknown as Array<{ order_id: string }>;
    const secondResult = second.data as unknown as Array<{ order_id: string }>;
    expect(secondResult[0]?.order_id).toBe(firstResult[0]?.order_id);

    const orders = await listOrdersByCheckoutToken(token);
    expect(orders).toHaveLength(1);

    const { data: product } = await supabase
      .from("products")
      .select("stock")
      .eq("id", productA.id)
      .single();
    expect(product?.stock).toBe(7);
  });

  it("rollback semua order jika stok salah satu produk tidak cukup", async () => {
    const token = randomUUID();
    const supabase = getServiceClient();
    const lowStock = await createTestProduct(sellerB.storeId, {
      name: "Checkout Low Stock",
      slug: `${runId}-checkout-low`,
      price: 10000,
      stock: 1,
    });

    const { error } = await supabase.rpc("create_checkout", {
      p_payload: payload(token, [
        { seller: sellerA, product: productA, quantity: 1 },
        { seller: sellerB, product: lowStock, quantity: 2 },
      ]),
    });

    expect(error?.code).toBe("P0003");
    expect(await listOrdersByCheckoutToken(token)).toHaveLength(0);

    const { data: stocks } = await supabase
      .from("products")
      .select("id,stock")
      .in("id", [productA.id, lowStock.id]);
    expect(stocks?.find((row) => row.id === lowStock.id)?.stock).toBe(1);
    expect(stocks?.find((row) => row.id === productA.id)?.stock).toBe(7);
  });

  it("mengembalikan stok saat order dibatalkan dan menolak cancel ganda", async () => {
    const token = randomUUID();
    const supabase = getServiceClient();
    const { data, error } = await supabase.rpc("create_checkout", {
      p_payload: payload(token, [{ seller: sellerA, product: productA, quantity: 2 }]),
    });

    expect(error).toBeNull();
    const result = data as unknown as Array<{ order_id: string }>;
    const orderId = result[0]?.order_id;

    if (!orderId) {
      throw new Error("Order id tidak ditemukan.");
    }

    const stockOf = async (): Promise<number | undefined> => {
      const { data: product } = await supabase
        .from("products")
        .select("stock")
        .eq("id", productA.id)
        .single();

      return product?.stock;
    };

    expect(await stockOf()).toBe(5);

    // Seller lain tidak boleh mengubah order ini.
    await expect(updateOrderStatus(orderId, sellerB.storeId, "cancelled")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    expect(await stockOf()).toBe(5);

    const cancelled = await updateOrderStatus(orderId, sellerA.storeId, "cancelled");
    expect(cancelled.status).toBe("cancelled");
    expect(await stockOf()).toBe(7);

    // Idempoten: cancel ulang tidak menambah stok lagi.
    await updateOrderStatus(orderId, sellerA.storeId, "cancelled");
    expect(await stockOf()).toBe(7);

    // Order yang sudah dibatalkan tidak dapat diaktifkan kembali.
    await expect(updateOrderStatus(orderId, sellerA.storeId, "processing")).rejects.toMatchObject({
      code: "CONFLICT",
    });
  });
});
