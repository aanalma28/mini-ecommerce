import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  getCartInsights,
  getHourlySales,
  getRecentOrders,
  getSalesMetrics,
  getSalesTimeseries,
  getTopProducts,
} from "@/lib/repositories/analytics";
import {
  cleanupRun,
  createTestCartEvent,
  createTestOrder,
  createTestProduct,
  createTestSeller,
  makeRunId,
  type TestSeller,
} from "./helpers/fixtures";
import { integrationEnabled } from "./setup";
import type { Product } from "@/types/domain";

const describeDb = integrationEnabled ? describe : describe.skip;

describeDb("dashboard analytics", () => {
  const runId = makeRunId();
  let seller: TestSeller;
  let product: Product;

  beforeAll(async () => {
    seller = await createTestSeller(runId, "analytics");
    product = await createTestProduct(seller.storeId, {
      name: "Produk Analytics",
      slug: `${runId}-analytics`,
      price: 25000,
      stock: 10,
    });
    await createTestOrder(seller.storeId, product, { quantity: 2 });
    await createTestCartEvent(seller.storeId, product.id);
  });

  afterAll(async () => {
    await cleanupRun(runId);
  });

  it("menghitung KPI penjualan toko", async () => {
    const metrics = await getSalesMetrics({ storeId: seller.storeId, days: 30 });

    expect(metrics.revenue).toBe(50000);
    expect(metrics.orders).toBe(1);
    expect(metrics.itemsSold).toBe(2);
    expect(metrics.avgOrderValue).toBe(50000);
  });

  it("membuat timeseries 7 hari dan 24 jam", async () => {
    const week = await getSalesTimeseries({ storeId: seller.storeId, days: 7 });
    const hourly = await getHourlySales(seller.storeId);

    expect(week).toHaveLength(7);
    expect(hourly).toHaveLength(24);
    expect(week.reduce((total, point) => total + point.revenue, 0)).toBe(50000);
    expect(hourly.reduce((total, point) => total + point.revenue, 0)).toBe(50000);
  });

  it("mengambil pesanan terbaru, produk terlaris, dan insight cart", async () => {
    const recent = await getRecentOrders({ storeId: seller.storeId, limit: 5 });
    const top = await getTopProducts({ storeId: seller.storeId, limit: 5 });
    const insights = await getCartInsights({ storeId: seller.storeId, limit: 5 });

    expect(recent[0]?.store_id).toBe(seller.storeId);
    expect(top.some((row) => row.product_id === product.id)).toBe(true);
    expect(insights.some((row) => row.product_id === product.id)).toBe(true);
  });
});
