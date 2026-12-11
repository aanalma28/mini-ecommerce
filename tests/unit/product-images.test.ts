import { describe, expect, it } from "vitest";

import { detectImageType, MAX_PRODUCT_IMAGE_BYTES } from "@/lib/product-images";

const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

describe("detectImageType", () => {
  it("mendeteksi PNG dari magic bytes", () => {
    const bytes = new Uint8Array(Buffer.from(PNG_BASE64, "base64"));

    expect(detectImageType(bytes)).toEqual({
      mime: "image/png",
      extension: "png",
    });
  });

  it("mendeteksi JPEG dan WebP", () => {
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toEqual({
      mime: "image/jpeg",
      extension: "jpg",
    });

    expect(
      detectImageType(
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]),
      ),
    ).toEqual({ mime: "image/webp", extension: "webp" });
  });

  it("menolak file yang bukan gambar", () => {
    expect(detectImageType(new TextEncoder().encode("hello world"))).toBeNull();
  });

  it("menetapkan batas ukuran 2 MB", () => {
    expect(MAX_PRODUCT_IMAGE_BYTES).toBe(2 * 1024 * 1024);
  });
});
