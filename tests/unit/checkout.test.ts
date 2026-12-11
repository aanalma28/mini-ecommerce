import { describe, expect, it } from "vitest";

import { parseRajaOngkirCities, parseRajaOngkirCosts } from "@/lib/shipping/rajaongkir";
import { checkoutSchema } from "@/lib/validation/checkout";
import { buildOrderWhatsAppUrl } from "@/lib/whatsapp";
import type { OrderWithStore } from "@/types/domain";

const STORE_ID = "11111111-1111-4111-8111-111111111111";
const PRODUCT_ID = "22222222-2222-4222-8222-222222222222";
const TOKEN = "33333333-3333-4333-8333-333333333333";

describe("checkoutSchema", () => {
  it("menerima checkout valid dan menormalisasi nomor HP", () => {
    const parsed = checkoutSchema.safeParse({
      checkoutToken: TOKEN,
      customer: {
        name: "Buyer",
        email: "buyer@example.test",
        phone: "0812-3456-7890",
      },
      address: {
        postalCode: "10110",
        addressLine: "Jl. Contoh No. 1",
        village: "Gambir",
        district: "Gambir",
        city: "Jakarta Pusat",
        province: "DKI Jakarta",
      },
      items: [{ productId: PRODUCT_ID, storeId: STORE_ID, quantity: 2 }],
      shipping: [
        { storeId: STORE_ID, courier: "jne", service: "REG", cost: 15000, pending: false },
      ],
    });

    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.customer.phone).toBe("6281234567890");
  });

  it("menolak checkout tanpa item", () => {
    const parsed = checkoutSchema.safeParse({
      checkoutToken: TOKEN,
      customer: { name: "Buyer", email: "buyer@example.test", phone: "081234567890" },
      address: {
        postalCode: "10110",
        addressLine: "Jl. Contoh",
        village: "Gambir",
        district: "Gambir",
        city: "Jakarta Pusat",
        province: "DKI Jakarta",
      },
      items: [],
      shipping: [],
    });

    expect(parsed.success).toBe(false);
  });
});

describe("parseRajaOngkir", () => {
  it("mengurai daftar kota", () => {
    const cities = parseRajaOngkirCities({
      rajaongkir: {
        results: [
          {
            city_id: "1571",
            city_name: "Jakarta Pusat",
            province: "DKI Jakarta",
            type: "Kota",
          },
        ],
      },
    });

    expect(cities[0]?.city_id).toBe("1571");
  });

  it("mengurai biaya kirim dan mengurutkan termurah", () => {
    const rates = parseRajaOngkirCosts({
      rajaongkir: {
        results: [
          {
            code: "jne",
            costs: [
              {
                service: "YES",
                description: "Yakin Esok Sampai",
                cost: [{ value: 30000, etd: "1-1" }],
              },
              { service: "REG", description: "Reguler", cost: [{ value: 18000, etd: "2-3" }] },
            ],
          },
        ],
      },
    });

    expect(rates).toHaveLength(2);
    expect(rates[0]).toMatchObject({ service: "REG", cost: 18000 });
  });
});

describe("WhatsApp message", () => {
  it("membuat tautan wa.me dengan ringkasan pesanan", () => {
    const order = {
      id: "order-1",
      store_id: STORE_ID,
      order_number: "ME-261210-0001",
      checkout_token: TOKEN,
      session_id: null,
      customer_name: "Buyer",
      customer_email: "buyer@example.test",
      customer_phone: "6281234567890",
      postal_code: "10110",
      address_line: "Jl. Contoh No. 1",
      village: "Gambir",
      district: "Gambir",
      city: "Jakarta Pusat",
      province: "DKI Jakarta",
      notes: "Titip di pos",
      shipping_courier: "jne",
      shipping_service: "REG",
      shipping_etd: "2-3",
      shipping_cost: 15000,
      shipping_pending: false,
      subtotal: 50000,
      total: 65000,
      status: "whatsapp_sent",
      created_at: "2026-12-10T00:00:00.000Z",
      updated_at: "2026-12-10T00:00:00.000Z",
      completed_at: null,
      order_items: [
        {
          id: "item-1",
          order_id: "order-1",
          product_id: PRODUCT_ID,
          product_name: "Kopi",
          product_sku: null,
          unit_price: 25000,
          quantity: 2,
          line_total: 50000,
          created_at: "2026-12-10T00:00:00.000Z",
        },
      ],
      stores: {
        id: STORE_ID,
        name: "Toko Kopi",
        slug: "toko-kopi",
        whatsapp_number: "628111111111",
      },
    } satisfies OrderWithStore;

    const result = buildOrderWhatsAppUrl(order);

    expect(result).not.toBeNull();

    const message = decodeURIComponent(result!.url).replace(/\u00a0/g, " ");

    expect(result?.url.startsWith("https://wa.me/628111111111?text=")).toBe(true);
    expect(message).toContain("ME-261210-0001");
    expect(message).toContain("Toko Kopi");
    expect(message).toContain("Rp 65.000");
  });
});
