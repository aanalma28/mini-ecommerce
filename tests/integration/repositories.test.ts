import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { AppError } from "@/lib/errors";
import {
  getAdminByEmail,
  getAdminById,
  getSuperadminId,
  touchLastLogin,
} from "@/lib/repositories/admins";
import { listCategories } from "@/lib/repositories/categories";
import {
  getCartInsights,
  listCartEventsByStore,
  recordCartEvent,
} from "@/lib/repositories/cart-events";
import {
  getDailySummary,
  getPlatformTotals,
  getProductPerformance,
  getStoreOverview,
} from "@/lib/repositories/dashboard";
import {
  countOrdersByStore,
  getOrderByNumber,
  getRecentOrdersByStore,
  listOrdersByCheckoutToken,
  listOrdersByStore,
  updateOrderStatus,
} from "@/lib/repositories/orders";
import {
  createProduct,
  getProductForStore,
  getPublicProduct,
  listFeaturedProducts,
  listLowStockProducts,
  listProductsByStore,
  updateProduct,
  archiveProduct,
} from "@/lib/repositories/products";
import { searchPostalCodes } from "@/lib/repositories/postal-codes";
import {
  getPublicStoreBySlug,
  getStoreById,
  getStoreByOwnerId,
  listPublicStores,
  listStoresForAdmin,
  updateStoreSettings,
} from "@/lib/repositories/stores";
import {
  createTestCartEvent,
  createTestOrder,
  createTestPostalCode,
  createTestProduct,
  createTestSeller,
  cleanupRun,
  getTestStore,
  makeRunId,
  type TestSeller,
} from "./helpers/fixtures";
import { integrationEnabled } from "./setup";

const describeDb = integrationEnabled ? describe : describe.skip;

describeDb("repository data layer", () => {
  const runId = makeRunId();
  let sellerA: TestSeller;
  let sellerB: TestSeller;
  let pendingSeller: TestSeller;

  beforeAll(async () => {
    sellerA = await createTestSeller(runId, "a");
    sellerB = await createTestSeller(runId, "b");
    pendingSeller = await createTestSeller(runId, "pending", false);
  });

  afterAll(async () => {
    await cleanupRun(runId);
  });

  it("registrasi seller membuat toko pending dan akun nonaktif", async () => {
    const store = await getTestStore(pendingSeller.storeId);

    expect(store.status).toBe("pending");

    const admin = await getAdminByEmail(pendingSeller.email);
    expect(admin?.role).toBe("seller");
    expect(admin?.is_active).toBe(false);
  });

  it("approval mengaktifkan toko dan akun", async () => {
    const store = await getTestStore(sellerA.storeId);
    const admin = await getAdminByEmail(sellerA.email);

    expect(store.status).toBe("active");
    expect(admin?.is_active).toBe(true);
    expect(await getStoreByOwnerId(sellerA.adminId)).toMatchObject({
      id: sellerA.storeId,
    });

    await touchLastLogin(sellerA.adminId);
    expect((await getAdminById(sellerA.adminId))?.last_login_at).not.toBeNull();
    expect(await getSuperadminId()).toBeTruthy();
  });

  it("kategori seed tersedia untuk storefront", async () => {
    const categories = await listCategories();

    expect(categories.length).toBeGreaterThanOrEqual(5);
  });

  it("pengaturan toko dapat diperbarui dan terlihat superadmin", async () => {
    const updated = await updateStoreSettings(sellerA.storeId, {
      name: `${runId} Updated`,
      slug: sellerA.slug,
      tagline: "Tagline baru",
      whatsappNumber: "628111111112",
      originAddress: "Jl. Baru",
      originPostalCode: "10110",
      originCity: "Jakarta Pusat",
      originCityId: "1571",
      originProvince: "DKI Jakarta",
      lowStockThreshold: 7,
    });

    expect(updated).toMatchObject({
      name: `${runId} Updated`,
      whatsapp_number: "628111111112",
      low_stock_threshold: 7,
    });

    const adminStores = await listStoresForAdmin({ q: `${runId} Updated` });
    expect(adminStores.items.some((store) => store.id === sellerA.storeId)).toBe(true);
    expect((await getStoreById(sellerA.storeId))?.name).toBe(`${runId} Updated`);
  });

  it("toko aktif terlihat publik, toko pending tidak", async () => {
    const stores = await listPublicStores({ q: runId });
    const slugs = stores.items.map((store) => store.slug);

    expect(slugs).toContain(sellerA.slug);
    expect(slugs).toContain(sellerB.slug);
    expect(slugs).not.toContain(pendingSeller.slug);
    expect(await getPublicStoreBySlug(pendingSeller.slug)).toBeNull();
  });

  it("produk dapat dibuat, dibaca publik, dan diisolasi per toko", async () => {
    const product = await createProduct(sellerA.storeId, {
      name: "Produk Repository",
      slug: `${runId}-produk-repo`,
      categoryId: null,
      description: "Deskripsi produk",
      price: 30_000,
      compareAtPrice: null,
      stock: 7,
      weightGrams: 250,
      status: "active",
      isFeatured: true,
    });

    const publicProduct = await getPublicProduct(sellerA.slug, product.slug);
    expect(publicProduct?.name).toBe("Produk Repository");
    expect(publicProduct?.stores?.slug).toBe(sellerA.slug);

    expect(await getProductForStore(product.id, sellerB.storeId)).toBeNull();

    const listA = await listProductsByStore(sellerA.storeId);
    expect(listA.items.some((item) => item.id === product.id)).toBe(true);

    const updated = await updateProduct(product.id, sellerA.storeId, {
      price: 35_000,
      stock: 3,
    });
    expect(updated.price).toBe(35_000);
    expect(updated.stock).toBe(3);

    const featured = await listFeaturedProducts(20);
    const lowStock = await listLowStockProducts(sellerA.storeId, 3);
    expect(featured.some((item) => item.id === product.id)).toBe(true);
    expect(lowStock.some((item) => item.id === product.id)).toBe(true);

    await archiveProduct(product.id, sellerA.storeId);
    expect(await getPublicProduct(sellerA.slug, product.slug)).toBeNull();
  });

  it("order hanya terlihat oleh toko pemilik dan status dapat diubah", async () => {
    const product = await createTestProduct(sellerA.storeId, {
      name: "Produk Order",
      slug: `${runId}-produk-order`,
    });
    const order = await createTestOrder(sellerA.storeId, product);

    const ordersA = await listOrdersByStore(sellerA.storeId);
    const ordersB = await listOrdersByStore(sellerB.storeId);

    expect(ordersA.items.some((item) => item.id === order.id)).toBe(true);
    expect(ordersB.items.some((item) => item.id === order.id)).toBe(false);
    expect(await countOrdersByStore(sellerA.storeId)).toBeGreaterThan(0);

    expect((await getOrderByNumber(order.order_number))?.id).toBe(order.id);
    expect(
      (await listOrdersByCheckoutToken(order.checkout_token)).some((item) => item.id === order.id),
    ).toBe(true);
    expect(
      (await getRecentOrdersByStore(sellerA.storeId)).some((item) => item.id === order.id),
    ).toBe(true);

    const confirmed = await updateOrderStatus(order.id, sellerA.storeId, "confirmed");
    expect(confirmed.status).toBe("confirmed");

    await expect(updateOrderStatus(order.id, sellerB.storeId, "confirmed")).rejects.toBeInstanceOf(
      AppError,
    );
  });

  it("event cart dan insight terpisah per toko", async () => {
    const product = await createTestProduct(sellerA.storeId, {
      name: "Produk Insight",
      slug: `${runId}-produk-insight`,
    });

    await createTestCartEvent(sellerA.storeId, product.id);
    await recordCartEvent({
      storeId: sellerA.storeId,
      sessionId: crypto.randomUUID(),
      productId: product.id,
      eventType: "add",
      quantity: 1,
      unitPrice: product.price,
      referrer: "https://example.test",
    });

    const insightsA = await getCartInsights(sellerA.storeId);
    const insightsB = await getCartInsights(sellerB.storeId);
    const insight = insightsA.find((row) => row.product_id === product.id);

    expect(insight?.adds_7d).toBeGreaterThanOrEqual(2);
    expect(insightsB.some((row) => row.product_id === product.id)).toBe(false);

    const events = await listCartEventsByStore(sellerA.storeId);
    expect(events.length).toBeGreaterThanOrEqual(2);
  });

  it("view dashboard menghitung order toko", async () => {
    const today = new Date();
    const from = new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const to = new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const summary = await getDailySummary(sellerA.storeId, from, to);
    const overview = await getStoreOverview(sellerA.storeId);
    const performance = await getProductPerformance(sellerA.storeId);
    const platform = await getPlatformTotals();

    expect(summary.length).toBeGreaterThan(0);
    expect(summary[0]?.orders_count).toBeGreaterThan(0);
    expect(overview[0]?.store_id).toBe(sellerA.storeId);
    expect(overview[0]?.orders_count).toBeGreaterThan(0);
    expect(performance.length).toBeGreaterThan(0);
    expect(platform.stores).toBeGreaterThanOrEqual(2);
    expect(platform.orders).toBeGreaterThanOrEqual(1);
  });

  it("pencarian kode pos memakai cache database", async () => {
    await createTestPostalCode(runId);
    const results = await searchPostalCodes(runId);

    expect(results.some((row) => row.city === `${runId} City`)).toBe(true);
  });
});
