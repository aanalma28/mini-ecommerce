import { describe, expect, it } from "vitest";

import {
  normalizePhone,
  normalizePhoneSafe,
  sanitizeSearchTerm,
  slugify,
} from "@/lib/validation/common";
import { cartEventSchema } from "@/lib/validation/product";
import { productInputSchema } from "@/lib/validation/product";
import { registerSellerSchema, storeSettingsSchema } from "@/lib/validation/store";

describe("normalisasi nomor HP", () => {
  it("mengubah 08xx, +62, dan 62 menjadi format 62", () => {
    expect(normalizePhoneSafe("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhoneSafe("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizePhoneSafe("81234567890")).toBe("6281234567890");
    expect(normalizePhone("081234567890")).toBe("6281234567890");
  });

  it("menolak nomor tidak valid", () => {
    expect(normalizePhoneSafe("12345")).toBeNull();
    expect(() => normalizePhone("abc")).toThrowError();
  });
});

describe("slug", () => {
  it("membuat slug aman dari nama produk", () => {
    expect(slugify("Kopi Arabika 250g!")).toBe("kopi-arabika-250g");
    expect(slugify("  Tumbler   Stainless  ")).toBe("tumbler-stainless");
  });
});

describe("registerSellerSchema", () => {
  it("menerima input valid dan menormalisasi email/HP", () => {
    const parsed = registerSellerSchema.parse({
      fullName: "Seller Satu",
      email: "SELLER@Example.com",
      password: "rahasia123",
      storeName: "Toko Satu",
      storeSlug: "toko-satu",
      whatsappNumber: "0812-3456-7890",
      originPostalCode: "10110",
    });

    expect(parsed.email).toBe("seller@example.com");
    expect(parsed.whatsappNumber).toBe("6281234567890");
  });

  it("menolak password pendek dan kode pos salah", () => {
    expect(() =>
      registerSellerSchema.parse({
        fullName: "Seller",
        email: "seller@example.com",
        password: "pendek",
        storeName: "Toko",
        whatsappNumber: "081234567890",
        originPostalCode: "123",
      }),
    ).toThrowError();
  });
});

describe("productInputSchema", () => {
  it("menerima produk valid", () => {
    const parsed = productInputSchema.parse({
      name: "Kopi Arabika",
      slug: "kopi-arabika",
      price: 60000,
      stock: 10,
      weightGrams: 250,
    });

    expect(parsed.status).toBe("active");
    expect(parsed.isFeatured).toBe(false);
  });

  it("menolak harga coret lebih rendah dari harga jual", () => {
    expect(() =>
      productInputSchema.parse({
        name: "Kopi",
        slug: "kopi",
        price: 60000,
        compareAtPrice: 50000,
        stock: 1,
        weightGrams: 100,
      }),
    ).toThrowError();
  });

  it("menolak stok negatif", () => {
    expect(() =>
      productInputSchema.parse({
        name: "Kopi",
        slug: "kopi",
        price: 60000,
        stock: -1,
        weightGrams: 100,
      }),
    ).toThrowError();
  });
});

describe("storeSettingsSchema", () => {
  it("menormalisasi WhatsApp dan mengisi ambang stok default", () => {
    const parsed = storeSettingsSchema.parse({
      name: "Toko Baru",
      slug: "toko-baru",
      whatsappNumber: "0812-3456-7890",
      originPostalCode: "10110",
      originCity: "Jakarta Pusat",
      originProvince: "DKI Jakarta",
    });

    expect(parsed.whatsappNumber).toBe("6281234567890");
    expect(parsed.lowStockThreshold).toBe(5);
  });

  it("menolak slug tidak valid", () => {
    expect(() =>
      storeSettingsSchema.parse({
        name: "Toko",
        slug: "Toko Baru!",
        whatsappNumber: "081234567890",
      }),
    ).toThrowError();
  });
});

describe("cartEventSchema", () => {
  it("menerima event add", () => {
    const parsed = cartEventSchema.parse({
      storeId: "11111111-1111-4111-8111-111111111111",
      sessionId: "22222222-2222-4222-8222-222222222222",
      productId: "33333333-3333-4333-8333-333333333333",
      eventType: "add",
    });

    expect(parsed.quantity).toBe(1);
  });

  it("menolak tipe event tidak dikenal", () => {
    expect(() =>
      cartEventSchema.parse({
        storeId: "11111111-1111-4111-8111-111111111111",
        sessionId: "22222222-2222-4222-8222-222222222222",
        eventType: "unknown",
      }),
    ).toThrowError();
  });
});

describe("sanitizeSearchTerm", () => {
  it("membuang karakter sintaks PostgREST", () => {
    expect(sanitizeSearchTerm("kopi%arabika_(250g)")).toBe("kopi arabika 250g");
  });
});
