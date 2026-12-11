import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { MAX_PRODUCT_IMAGES } from "@/lib/product-images";
import {
  countProductImages,
  createProductImage,
  deleteProductImageRow,
  listProductImages,
  setPrimaryProductImage,
} from "@/lib/repositories/product-images";
import { getProductForStore } from "@/lib/repositories/products";
import { deleteProductImageObject, uploadProductImage } from "@/lib/storage/product-images";
import { getServiceClient } from "./helpers/clients";
import {
  cleanupRun,
  createTestProduct,
  createTestSeller,
  makeRunId,
  type TestSeller,
} from "./helpers/fixtures";
import { integrationEnabled } from "./setup";

const describeDb = integrationEnabled ? describe : describe.skip;

const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

function pngFile(name: string): File {
  return new File([Buffer.from(PNG_BASE64, "base64")], name, {
    type: "image/png",
  });
}

describeDb("product images", () => {
  const runId = makeRunId();
  let seller: TestSeller;
  let productId: string;
  const uploadedPaths: string[] = [];

  beforeAll(async () => {
    seller = await createTestSeller(runId, "images");
    const product = await createTestProduct(seller.storeId, {
      name: "Produk Gambar",
      slug: `${runId}-produk-gambar`,
    });
    productId = product.id;
  });

  afterAll(async () => {
    for (const path of uploadedPaths) {
      await deleteProductImageObject(path);
    }

    await cleanupRun(runId);
  });

  it("mengunggah gambar ke storage dan menyimpannya di database", async () => {
    const product = await getProductForStore(productId, seller.storeId);
    expect(product).not.toBeNull();

    const uploaded = await uploadProductImage({
      storeId: seller.storeId,
      productId,
      file: pngFile("utama.png"),
    });
    uploadedPaths.push(uploaded.storagePath);

    const image = await createProductImage({
      productId,
      url: uploaded.url,
      storagePath: uploaded.storagePath,
      altText: "Gambar utama",
      isPrimary: true,
    });

    expect(uploaded.url).toContain("/storage/v1/object/public/product-images/");
    expect(image.is_primary).toBe(true);
    expect(await countProductImages(productId)).toBe(1);
    expect(MAX_PRODUCT_IMAGES).toBe(5);
  });

  it("mengganti gambar utama dan menghapus gambar", async () => {
    const uploaded = await uploadProductImage({
      storeId: seller.storeId,
      productId,
      file: pngFile("kedua.png"),
    });
    uploadedPaths.push(uploaded.storagePath);

    const second = await createProductImage({
      productId,
      url: uploaded.url,
      storagePath: uploaded.storagePath,
      altText: "Gambar kedua",
      isPrimary: false,
    });

    const promoted = await setPrimaryProductImage(productId, second.id);
    expect(promoted.is_primary).toBe(true);

    const images = await listProductImages(productId);
    const first = images.find((image) => image.id !== second.id);
    expect(first?.is_primary).toBe(false);

    const deleted = await deleteProductImageRow(second.id, productId);
    expect(deleted?.id).toBe(second.id);
    await deleteProductImageObject(second.storage_path);

    const remaining = await listProductImages(productId);
    expect(remaining).toHaveLength(1);
    expect(remaining[0]?.is_primary).toBe(false);

    if (remaining[0]) {
      await setPrimaryProductImage(productId, remaining[0].id);
    }

    const objectCheck = await getServiceClient()
      .storage.from("product-images")
      .list(`${seller.storeId}/${productId}`);
    expect(objectCheck.error).toBeNull();
    expect(objectCheck.data).toHaveLength(1);
  });
});
