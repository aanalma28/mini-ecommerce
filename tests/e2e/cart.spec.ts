import { randomUUID } from "node:crypto";

import { expect, test } from "@playwright/test";
import { hash } from "bcryptjs";
import { config as loadEnv } from "dotenv";
import { Client } from "pg";

import { waitForHydration } from "./helpers/ui";

loadEnv({ path: ".env.local", quiet: true });

const enabled = process.env.ALLOW_DB_TESTS === "1" && Boolean(process.env.SUPABASE_DB_URL);
const describeCart = enabled ? test.describe : test.describe.skip;

describeCart("cart persistence multi-toko", () => {
  let db: Client;
  let runId = "";
  let storeSlug = "";
  let productSlug = "";
  let productName = "";

  test.beforeAll(async () => {
    runId = `e2e-${Date.now()}-${randomUUID().slice(0, 6)}`;
    storeSlug = runId;
    productSlug = `${runId}-produk`;
    productName = `Produk ${runId}`;

    db = new Client({
      connectionString: process.env.SUPABASE_DB_URL,
      ssl: { rejectUnauthorized: false },
    });
    await db.connect();

    const passwordHash = await hash("E2e1234!", 12);
    const { rows } = await db.query(
      `select public.register_seller($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) as id`,
      [
        "E2E Seller",
        `${runId}@itest.local`,
        passwordHash,
        `${runId} Store`,
        storeSlug,
        "628111111111",
        "1571",
        "Jakarta Pusat",
        "DKI Jakarta",
        "10110",
        "Jl. E2E",
      ],
    );
    const storeId = rows[0].id as string;

    await db.query(
      `select public.set_store_status($1,'active',(select id from public.admins where role='superadmin' limit 1))`,
      [storeId],
    );

    await db.query(
      `insert into public.products (store_id,name,slug,price,stock,weight_grams,status)
       values ($1,$2,$3,15000,10,100,'active')`,
      [storeId, productName, productSlug],
    );
  });

  test.afterAll(async () => {
    if (!db) {
      return;
    }

    await db.query(
      `delete from public.orders where store_id in (select id from public.stores where slug=$1)`,
      [storeSlug],
    );
    await db.query(`delete from public.stores where slug=$1`, [storeSlug]);
    await db.query(`delete from public.admins where email=$1`, [`${runId}@itest.local`]);
    await db.end();
  });

  test("cart bertahan setelah reload dan tersinkron antar tab", async ({ page, context }) => {
    const productUrl = `/toko/${storeSlug}/produk/${productSlug}`;

    await page.goto(productUrl);
    await waitForHydration(page, "main button");
    await page.getByRole("button", { name: /tambah ke keranjang/i }).click();
    await expect(page.getByTestId("cart-count")).toHaveText("1");

    await page.reload();
    await expect(page.getByTestId("cart-count")).toHaveText("1");

    await page.getByRole("button", { name: /^keranjang/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("link", { name: "Lihat keranjang" }).click();
    await expect(page).toHaveURL(/\/cart/);
    await expect(page.getByTestId("cart-item")).toHaveCount(1);
    await expect(page.getByTestId("cart-item").getByText(productName)).toBeVisible();

    const second = await context.newPage();
    await second.goto("/cart");
    await expect(second.getByTestId("cart-count")).toHaveText("1");

    await page.goto(productUrl);
    await waitForHydration(page, "main button");
    await page.getByRole("button", { name: /tambah ke keranjang/i }).click();
    await expect(page.getByTestId("cart-count")).toHaveText("2");
    await expect(second.getByTestId("cart-count")).toHaveText("2");

    await second.getByRole("button", { name: "Tambah jumlah" }).click();
    await expect(second.getByTestId("cart-qty")).toHaveText("3");

    await second.reload();
    await expect(second.getByTestId("cart-qty")).toHaveText("3");

    await second.getByRole("button", { name: /hapus /i }).click();
    await expect(second.getByText("Keranjang masih kosong")).toBeVisible();
  });
});
