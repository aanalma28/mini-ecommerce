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

const describeAuth = e2eEnabled() ? test.describe : test.describe.skip;

describeAuth("auth seller & superadmin", () => {
  let db: Awaited<ReturnType<typeof connectTestDb>>;
  let runId = "";
  let seller: E2eSeller;
  let superadmin: E2eSuperadmin;

  test.beforeAll(async () => {
    runId = makeRunId("e2e-auth");
    db = await connectTestDb();
    seller = await createE2eSeller(db, runId, { approve: false });
    superadmin = await createE2eSuperadmin(db, runId);
  });

  test.afterAll(async () => {
    if (db) {
      await cleanupE2e(db, runId);
      await db.end();
    }
  });

  test("toko pending ditolak, approval membuka akses, guard peran bekerja", async ({
    page,
    context,
  }) => {
    test.setTimeout(120_000);

    await page.goto("/admin/login");
    await waitForHydration(page);
    await page.fill("#email", seller.email);
    await page.fill("#password", E2E_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page.locator("form").getByRole("alert")).toContainText(
      /belum disetujui|menunggu persetujuan/,
      { timeout: 20_000 },
    );
    await expect(page).toHaveURL(/\/admin\/login/);

    await db.query(
      `select public.set_store_status($1,'active',(select id from public.admins where role='superadmin' limit 1))`,
      [seller.storeId],
    );

    await page.fill("#password", E2E_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin/dashboard");

    await page.goto("/admin/superadmin");
    await page.waitForURL("**/admin/dashboard");

    await context.clearCookies();
    await page.goto("/admin/login");
    await page.fill("#email", superadmin.email);
    await page.fill("#password", E2E_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL("**/admin/superadmin");

    await page.goto("/admin/superadmin/toko");
    await expect(page.getByRole("heading", { name: "Manajemen toko" })).toBeVisible();
  });
});
