import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  getStoreById,
  listStoresForAdmin,
  updateStoreLogo,
  updateStoreSettings,
} from "@/lib/repositories/stores";
import { deleteProductImageObject } from "@/lib/storage/product-images";
import { uploadStoreLogo } from "@/lib/storage/store-assets";
import { cleanupRun, createTestSeller, makeRunId, type TestSeller } from "./helpers/fixtures";
import { integrationEnabled } from "./setup";

const describeDb = integrationEnabled ? describe : describe.skip;

const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

describeDb("store settings", () => {
  const runId = makeRunId();
  let seller: TestSeller;

  beforeAll(async () => {
    seller = await createTestSeller(runId, "settings");
  });

  afterAll(async () => {
    await cleanupRun(runId);
  });

  it("memperbarui profil, WhatsApp, origin, dan ambang stok", async () => {
    const updated = await updateStoreSettings(seller.storeId, {
      name: `${runId} Updated`,
      slug: seller.slug,
      tagline: "Tagline baru",
      description: "Deskripsi baru",
      whatsappNumber: "628111111112",
      originAddress: "Jl. Baru",
      originPostalCode: "10110",
      originCity: "Jakarta Pusat",
      originCityId: "1571",
      originProvince: "DKI Jakarta",
      lowStockThreshold: 9,
    });

    expect(updated).toMatchObject({
      name: `${runId} Updated`,
      whatsapp_number: "628111111112",
      origin_city_id: "1571",
      low_stock_threshold: 9,
    });

    const adminList = await listStoresForAdmin({
      q: `${runId} Updated`,
      status: "active",
    });
    expect(adminList.items.some((store) => store.id === seller.storeId)).toBe(true);
    expect((await getStoreById(seller.storeId))?.name).toBe(`${runId} Updated`);
  });

  it("mengunggah dan menyimpan logo toko", async () => {
    const uploaded = await uploadStoreLogo({
      storeId: seller.storeId,
      file: new File([Buffer.from(PNG_BASE64, "base64")], "logo.png", {
        type: "image/png",
      }),
    });

    expect(uploaded.url).toContain("/storage/v1/object/public/product-images/stores/");

    const updated = await updateStoreLogo(seller.storeId, uploaded.url);
    expect(updated.logo_url).toBe(uploaded.url);

    await deleteProductImageObject(uploaded.storagePath);
    await updateStoreLogo(seller.storeId, null);
  });
});
