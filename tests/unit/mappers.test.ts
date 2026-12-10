import { describe, expect, it } from "vitest";

import { toCartInsightDto, toOrderSummaryDto, toProductDetailDto, toStoreDto } from "@/lib/mappers";
import type { OrderWithItems, ProductWithImages, Store } from "@/types/domain";

const store: Store = {
  id: "store-1",
  owner_id: "admin-1",
  name: "Toko Satu",
  slug: "toko-satu",
  tagline: "Tagline",
  description: "Deskripsi",
  logo_url: null,
  whatsapp_number: "6281234567890",
  contact_email: null,
  origin_address: "Jl. Asal",
  origin_postal_code: "10110",
  origin_city: "Jakarta Pusat",
  origin_city_id: "1571",
  origin_province: "DKI Jakarta",
  currency: "IDR",
  low_stock_threshold: 5,
  status: "active",
  rejection_reason: null,
  approved_at: null,
  approved_by: null,
  created_at: "2026-12-10T00:00:00.000Z",
  updated_at: "2026-12-10T00:00:00.000Z",
};

const product: ProductWithImages = {
  id: "product-1",
  store_id: store.id,
  category_id: null,
  name: "Kopi Arabika",
  slug: "kopi-arabika",
  sku: null,
  description: "Kopi enak",
  price: 60000,
  compare_at_price: 70000,
  stock: 5,
  weight_grams: 250,
  status: "active",
  is_featured: true,
  created_at: "2026-12-10T00:00:00.000Z",
  updated_at: "2026-12-10T00:00:00.000Z",
  product_images: [
    {
      id: "image-2",
      product_id: "product-1",
      url: "https://example.test/2.webp",
      storage_path: null,
      alt_text: "Kedua",
      is_primary: false,
      sort_order: 2,
      created_at: "2026-12-10T00:00:00.000Z",
    },
    {
      id: "image-1",
      product_id: "product-1",
      url: "https://example.test/1.webp",
      storage_path: null,
      alt_text: "Utama",
      is_primary: true,
      sort_order: 1,
      created_at: "2026-12-10T00:00:00.000Z",
    },
  ],
};

const order: OrderWithItems = {
  id: "order-1",
  store_id: store.id,
  order_number: "ME-261210-0001",
  checkout_token: "11111111-1111-4111-8111-111111111111",
  session_id: null,
  customer_name: "Buyer",
  customer_email: "buyer@example.test",
  customer_phone: "6281234567890",
  postal_code: "10110",
  address_line: "Jl. Buyer",
  village: null,
  district: null,
  city: null,
  province: null,
  notes: null,
  shipping_courier: null,
  shipping_service: null,
  shipping_etd: null,
  shipping_cost: 0,
  shipping_pending: false,
  subtotal: 120000,
  total: 120000,
  status: "whatsapp_sent",
  created_at: "2026-12-10T00:00:00.000Z",
  updated_at: "2026-12-10T00:00:00.000Z",
  completed_at: null,
  order_items: [
    {
      id: "item-1",
      order_id: "order-1",
      product_id: "product-1",
      product_name: "Kopi Arabika",
      product_sku: null,
      unit_price: 60000,
      quantity: 2,
      line_total: 120000,
      created_at: "2026-12-10T00:00:00.000Z",
    },
  ],
};

describe("mappers", () => {
  it("memetakan store ke DTO", () => {
    expect(toStoreDto(store)).toMatchObject({
      id: "store-1",
      slug: "toko-satu",
      whatsappNumber: "6281234567890",
      status: "active",
    });
  });

  it("memilih gambar utama dan mengurutkan galeri", () => {
    const dto = toProductDetailDto(product);

    expect(dto.imageUrl).toBe("https://example.test/1.webp");
    expect(dto.images.map((image) => image.url)).toEqual([
      "https://example.test/1.webp",
      "https://example.test/2.webp",
    ]);
    expect(dto.store.id).toBe(store.id);
  });

  it("menghitung item order", () => {
    expect(toOrderSummaryDto(order)).toMatchObject({
      orderNumber: "ME-261210-0001",
      itemCount: 2,
      total: 120000,
    });
  });

  it("memetakan insight cart", () => {
    expect(
      toCartInsightDto({
        store_id: store.id,
        product_id: "product-1",
        name: "Kopi Arabika",
        slug: "kopi-arabika",
        adds_7d: 4,
        unique_sessions_7d: 3,
        last_added_at: "2026-12-10T00:00:00.000Z",
      }),
    ).toMatchObject({ adds7d: 4, uniqueSessions7d: 3 });
  });
});
