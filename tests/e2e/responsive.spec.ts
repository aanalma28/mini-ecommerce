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

const describeResponsive = e2eEnabled() ? test.describe : test.describe.skip;

const VIEWPORTS = [
  { name: "360", width: 360, height: 800 },
  { name: "390", width: 390, height: 844 },
  { name: "768", width: 768, height: 1024 },
  { name: "1280", width: 1280, height: 900 },
];

describeResponsive("matriks responsive", () => {
  let db: Awaited<ReturnType<typeof connectTestDb>>;
  let runId = "";
  let seller: E2eSeller;

  test.beforeAll(async () => {
    runId = makeRunId("e2e-responsive");
    db = await connectTestDb();
    seller = await createE2eSeller(db, runId);
  });

  test.afterAll(async () => {
    if (db) {
      await cleanupE2e(db, runId);
      await db.end();
    }
  });

  test("tidak ada horizontal scroll di 360/390/768/1280", async ({ browser }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium", "Matriks viewport diuji sekali di Chromium.");
    test.setTimeout(240_000);
    const publicPaths = [
      "/",
      "/produk",
      `/toko/${seller.slug}`,
      `/toko/${seller.slug}/produk/${seller.productSlug}`,
      "/cart",
      "/checkout",
      "/daftar-penjual",
      "/admin/login",
    ];
    const adminPaths = [
      "/admin/dashboard",
      "/admin/pesanan",
      "/admin/products",
      "/admin/pengaturan",
    ];
    const failures: Array<{ viewport: string; path: string; width: number; scroll: number }> = [];

    for (const viewport of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        hasTouch: viewport.width < 1024,
        isMobile: viewport.width < 768,
      });
      const page = await context.newPage();

      async function check(path: string) {
        await page.goto(path);
        await page.waitForLoadState("domcontentloaded");
        await page.waitForTimeout(250);
        const dimensions = await page.evaluate(() => ({
          width: window.innerWidth,
          scroll: document.documentElement.scrollWidth,
        }));

        if (dimensions.scroll > dimensions.width + 1) {
          failures.push({
            viewport: viewport.name,
            path,
            width: dimensions.width,
            scroll: dimensions.scroll,
          });
        }
      }

      for (const path of publicPaths) {
        await check(path);
      }

      await page.goto("/admin/login");
      await waitForHydration(page);
      await page.fill("#email", seller.email);
      await page.fill("#password", E2E_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL("**/admin/dashboard", { timeout: 20_000 });

      for (const path of adminPaths) {
        await check(path);
      }

      await context.close();
    }

    expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
  });
});
