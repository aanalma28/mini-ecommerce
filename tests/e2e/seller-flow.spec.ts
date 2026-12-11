import { randomUUID } from "node:crypto";

import { expect, test } from "@playwright/test";
import { config as loadEnv } from "dotenv";

import {
  cleanupE2e,
  connectTestDb,
  createE2eSeller,
  E2E_PASSWORD,
  e2eEnabled,
  makeRunId,
  type E2eSeller,
} from "./helpers/fixtures";
import { waitForHydration } from "./helpers/ui";

loadEnv({ path: ".env.local", quiet: true });

const describeSeller = e2eEnabled() ? test.describe : test.describe.skip;

describeSeller("alur seller", () => {
  let db: Awaited<ReturnType<typeof connectTestDb>>;
  let runId = "";
  let seller: E2eSeller;

  test.beforeAll(async () => {
    runId = makeRunId("e2e-seller");
    db = await connectTestDb();
    seller = await createE2eSeller(db, runId);
  });

  test.afterAll(async () => {
    if (db) {
      await cleanupE2e(db, runId);
      await db.end();
    }
  });

  test("login, CRUD produk, dan batalkan order dengan restore stok", async ({ page }) => {
    test.setTimeout(180_000);
    const productName = `Produk Baru ${runId}`;

    await page.goto("/admin/login");
    await waitForHydration(page);
    await page.fill("#email", seller.email);
    await page.fill("#password", E2E_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin/dashboard");

    await page.goto("/admin/products/new");
    await page.fill("#name", productName);
    await page.fill("#description", "Produk dibuat oleh E2E S9.");
    await page.fill("#price", "42000");
    await page.fill("#stock", "7");
    await page.fill("#weightGrams", "300");
    await page.getByRole("button", { name: "Buat produk" }).click();
    await page.waitForURL(/\/admin\/products\/[^/]+\/edit/, { timeout: 30_000 });

    const productId = page.url().match(/\/admin\/products\/([^/]+)\/edit/)?.[1] ?? "";
    expect(productId).toBeTruthy();
    const created = await db.query(`select slug,price,stock from public.products where id=$1`, [
      productId,
    ]);
    const slug = created.rows[0].slug as string;
    expect(Number(created.rows[0].price)).toBe(42000);

    await page.goto(`/toko/${seller.slug}/produk/${slug}`);
    await expect(page.getByRole("heading", { name: productName })).toBeVisible();

    await page.goto(`/admin/products/${productId}/edit`);
    await page.fill("#price", "45000");
    await page.fill("#stock", "9");
    const updateResponse = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/seller/products/${productId}`) &&
        response.request().method() === "PATCH",
      { timeout: 30_000 },
    );
    await page.getByRole("button", { name: "Simpan perubahan" }).click();
    expect((await updateResponse).status()).toBe(200);
    await expect(page.getByText("Perubahan tersimpan.")).toBeVisible({ timeout: 20_000 });
    const updated = await db.query(`select price,stock from public.products where id=$1`, [
      productId,
    ]);
    expect(Number(updated.rows[0].price)).toBe(45000);
    expect(updated.rows[0].stock).toBe(9);

    const checkoutToken = randomUUID();
    const payload = {
      checkout_token: checkoutToken,
      session_id: randomUUID(),
      customer: {
        name: "Buyer Seller E2E",
        email: "buyer-seller-e2e@itest.local",
        phone: "628123456789",
        postal_code: "10110",
        address_line: "Jl. Seller E2E",
        city: "Jakarta Pusat",
        province: "DKI Jakarta",
      },
      stores: [
        {
          store_id: seller.storeId,
          shipping_courier: "jne",
          shipping_service: "REG",
          shipping_cost: 10000,
          shipping_pending: false,
          items: [{ product_id: productId, quantity: 2 }],
        },
      ],
    };
    const checkout = await db.query(`select public.create_checkout($1::jsonb) as result`, [
      JSON.stringify(payload),
    ]);
    const orderId = checkout.rows[0].result[0].order_id as string;
    expect(
      (await db.query(`select stock from public.products where id=$1`, [productId])).rows[0].stock,
    ).toBe(7);

    await page.goto("/admin/pesanan");
    const statusSelect = page.locator('select[aria-label="Ubah status pesanan"]');
    await expect(statusSelect).toBeVisible();

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().includes(`/api/seller/orders/${orderId}`) &&
        response.request().method() === "PATCH",
    );
    await statusSelect.selectOption("cancelled");
    expect((await responsePromise).status()).toBe(200);
    await expect(statusSelect).toBeDisabled();
    await expect(statusSelect).toHaveValue("cancelled");

    const final = await db.query(
      `select o.status, p.stock from public.orders o join public.products p on p.id=$2 where o.id=$1`,
      [orderId, productId],
    );
    expect(final.rows[0]).toMatchObject({ status: "cancelled", stock: 9 });
  });
});
