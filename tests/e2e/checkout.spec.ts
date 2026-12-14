import { randomUUID } from "node:crypto";

import { expect, test } from "@playwright/test";
import { hash } from "bcryptjs";
import { config as loadEnv } from "dotenv";
import { Client } from "pg";

import { waitForHydration } from "./helpers/ui";

loadEnv({ path: ".env.local", quiet: true });

const enabled = process.env.ALLOW_DB_TESTS === "1" && Boolean(process.env.SUPABASE_DB_URL);
const describeCheckout = enabled ? test.describe : test.describe.skip;

describeCheckout("checkout split per toko", () => {
  let db: Client;
  let runId = "";
  let sellerA = { email: "", slug: "", storeId: "", productSlug: "" };
  let sellerB = { email: "", slug: "", storeId: "", productSlug: "" };
  const productIds: string[] = [];

  test.beforeAll(async () => {
    runId = `e2e-checkout-${Date.now()}-${randomUUID().slice(0, 6)}`;
    db = new Client({
      connectionString: process.env.SUPABASE_DB_URL,
      ssl: { rejectUnauthorized: false },
    });
    await db.connect();

    const passwordHash = await hash("E2e1234!", 12);
    const sellers = [
      { key: "a", name: "Toko Checkout A", slug: `${runId}-a`, product: `${runId}-produk-a` },
      { key: "b", name: "Toko Checkout B", slug: `${runId}-b`, product: `${runId}-produk-b` },
    ];

    for (const [index, seller] of sellers.entries()) {
      const email = `${runId}-${seller.key}@itest.local`;
      const { rows } = await db.query(
        `select public.register_seller($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) as id`,
        [
          seller.name,
          email,
          passwordHash,
          seller.name,
          seller.slug,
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

      const { rows: productRows } = await db.query(
        `insert into public.products (store_id,name,slug,price,stock,weight_grams,status)
         values ($1,$2,$3,$4,10,500,'active') returning id`,
        [storeId, `Produk ${seller.key.toUpperCase()}`, seller.product, 25000 + index * 5000],
      );
      productIds.push(productRows[0].id as string);

      if (index === 0) {
        sellerA = { email, slug: seller.slug, storeId, productSlug: seller.product };
      } else {
        sellerB = { email, slug: seller.slug, storeId, productSlug: seller.product };
      }
    }

    await db.query(
      `insert into public.postal_codes (postal_code,village,district,city,province,city_id)
       values ('99998',$1,$2,'Jakarta Pusat','DKI Jakarta',null)
       on conflict (postal_code,village,district) do nothing`,
      [`${runId} Village`, `${runId} District`],
    );
  });

  test.afterAll(async () => {
    if (!db) {
      return;
    }

    await db.query(
      `delete from public.orders where store_id in (select id from public.stores where slug like $1)`,
      [`${runId}%`],
    );
    await db.query(`delete from public.stores where slug like $1`, [`${runId}%`]);
    await db.query(`delete from public.admins where email like $1`, [`${runId}%`]);
    await db.query(`delete from public.postal_codes where village like $1`, [`${runId}%`]);
    await db.end();
  });

  test("membuat 2 order dan 2 link WhatsApp dari satu checkout", async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(`/toko/${sellerA.slug}/produk/${sellerA.productSlug}`);
    await waitForHydration(page, "main button");
    await page.getByRole("button", { name: /tambah ke keranjang/i }).click();
    await page.goto(`/toko/${sellerB.slug}/produk/${sellerB.productSlug}`);
    await waitForHydration(page, "main button");
    await page.getByRole("button", { name: /tambah ke keranjang/i }).click();
    await expect(page.getByTestId("cart-count")).toHaveText("2");

    await page.goto("/cart");
    await page.getByRole("link", { name: "Lanjut ke checkout" }).click();
    await expect(page).toHaveURL(/\/checkout$/, { timeout: 20_000 });

    await waitForHydration(page, "#customerName");
    await page.fill("#customerName", "Buyer E2E");
    await page.fill("#customerEmail", "buyer-e2e@itest.local");
    await page.fill("#customerPhone", "081234567890");
    await page.getByRole("button", { name: "Lanjut" }).click();

    await page.fill("#postalCode", "99998");
    await page.getByRole("button", { name: /99998/ }).first().click();
    await expect(page.locator("#city")).toHaveValue("Jakarta Pusat");
    await page.fill("#addressLine", "Jl. Checkout E2E No. 1");

    await expect
      .poll(
        async () => {
          const selects = await page.locator('fieldset[id^="shipping-"]').count();
          const pending = await page.getByText("Ongkir dikonfirmasi penjual").count();
          return selects + pending;
        },
        { timeout: 60_000 },
      )
      .toBeGreaterThanOrEqual(2);

    await page.getByRole("button", { name: "Lanjut" }).click();
    await expect(page.getByText("Review pesanan")).toBeVisible();
    await page.getByRole("button", { name: /buat pesanan/i }).click();

    await expect(page).toHaveURL(/\/checkout\/sukses\//, { timeout: 45_000 });
    const token = new URL(page.url()).pathname.split("/").pop() ?? "";

    await expect(page.getByRole("link", { name: /buka whatsapp penjual/i })).toHaveCount(2);
    const links = await page
      .getByRole("link", { name: /buka whatsapp penjual/i })
      .evaluateAll((elements) => elements.map((element) => (element as HTMLAnchorElement).href));
    expect(links.every((href) => href.startsWith("https://wa.me/"))).toBe(true);

    const { rows: orders } = await db.query(
      `select id,order_number,store_id,status,total from public.orders where checkout_token=$1 order by created_at`,
      [token],
    );
    expect(orders).toHaveLength(2);
    expect(orders.map((row) => row.status)).toEqual(["whatsapp_sent", "whatsapp_sent"]);

    const { rows: stocks } = await db.query(
      `select id,stock from public.products where id = any($1::uuid[])`,
      [productIds],
    );
    expect(stocks.map((row) => row.stock)).toEqual([9, 9]);

    await expect(page.getByTestId("cart-count")).toHaveCount(0);
  });
});
