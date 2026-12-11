import AxeBuilder from "@axe-core/playwright";

import { expect, test } from "@playwright/test";
import { config as loadEnv } from "dotenv";

import {
  cleanupE2e,
  connectTestDb,
  createE2eSeller,
  createE2eSuperadmin,
  E2E_PASSWORD,
  e2eEnabled,
  makeRunId,
  type E2eSeller,
  type E2eSuperadmin,
} from "./helpers/fixtures";
import { waitForHydration } from "./helpers/ui";

loadEnv({ path: ".env.local", quiet: true });

const describeA11y = e2eEnabled() ? test.describe : test.describe.skip;

async function login(page: import("@playwright/test").Page, email: string, path: string) {
  await page.goto("/admin/login");
  await waitForHydration(page);
  await page.fill("#email", email);
  await page.fill("#password", E2E_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(`**${path}`, { timeout: 20_000 });
}

describeA11y("aksesibilitas WCAG 2.1 AA", () => {
  let db: Awaited<ReturnType<typeof connectTestDb>>;
  let runId = "";
  let seller: E2eSeller;
  let superadmin: E2eSuperadmin;

  test.beforeAll(async () => {
    runId = makeRunId("e2e-a11y");
    db = await connectTestDb();
    seller = await createE2eSeller(db, runId);
    superadmin = await createE2eSuperadmin(db, runId);
  });

  test.afterAll(async () => {
    if (db) {
      await cleanupE2e(db, runId);
      await db.end();
    }
  });

  test("halaman publik dan admin tidak memiliki pelanggaran axe", async ({ page, context }) => {
    test.setTimeout(180_000);
    const violations: Array<{ page: string; id: string; nodes: number }> = [];

    async function scan(path: string) {
      await page.goto(path);
      await page.waitForLoadState("domcontentloaded");
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      for (const violation of result.violations) {
        violations.push({
          page: path,
          id: violation.id,
          nodes: violation.nodes.length,
        });
      }
    }

    for (const path of [
      "/",
      "/produk",
      `/toko/${seller.slug}`,
      `/toko/${seller.slug}/produk/${seller.productSlug}`,
      "/cart",
      "/checkout",
      "/daftar-penjual",
      "/admin/login",
    ]) {
      await scan(path);
    }

    await login(page, seller.email, "/admin/dashboard");
    for (const path of [
      "/admin/dashboard",
      "/admin/pesanan",
      "/admin/products",
      "/admin/pengaturan",
    ]) {
      await scan(path);
    }

    await context.clearCookies();
    await login(page, superadmin.email, "/admin/superadmin");
    for (const path of ["/admin/superadmin", "/admin/superadmin/toko"]) {
      await scan(path);
    }

    expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
  });
});
