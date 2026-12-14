import { describe, expect, it } from "vitest";

import { formatEtd, parseKomerceDestinations, parseRajaOngkirCosts } from "@/lib/shipping/rajaongkir";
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

describe("parseRajaOngkir (Komerce)", () => {
  it("mengurai destinasi kode pos dan merapikan huruf", () => {
    const destinations = parseKomerceDestinations({
      meta: { code: 200 },
      data: [
        {
          id: 4949,
          label: "BRAGA, SUMUR BANDUNG, BANDUNG, JAWA BARAT, 40111",
          province_name: "JAWA BARAT",
          city_name: "BANDUNG",
          district_name: "SUMUR BANDUNG",
          subdistrict_name: "BRAGA",
          zip_code: "40111",
        },
      ],
    });

    expect(destinations[0]).toEqual({
      id: "4949",
      village: "Braga",
      district: "Sumur Bandung",
      city: "Bandung",
      province: "Jawa Barat",
      postalCode: "40111",
    });
  });

  it("mengurai biaya kirim dan mengurutkan termurah", () => {
    const rates = parseRajaOngkirCosts({
      meta: { code: 200 },
      data: [
        { code: "jne", service: "YES", description: "Yakin Esok Sampai", cost: 30000, etd: "1 day" },
        { code: "jne", service: "REG", description: "Reguler", cost: 18000, etd: "2 day" },
      ],
    });

    expect(rates).toHaveLength(2);
    expect(rates[0]).toMatchObject({ courier: "jne", service: "REG", cost: 18000 });
  });

  it("membuang layanan motor, barang khusus, dokumen, SPS, dan kargo untuk paket ringan", () => {
    const row = (code: string, service: string, description: string, cost: number) => ({
      code,
      service,
      description,
      cost,
      etd: "3 day",
    });
    const payload = {
      data: [
        row("jnt", "EZ", "Reguler", 14000),
        row("tiki", "T15", "Motor Di Bawah 150cc/1500watt", 700000),
        row("jne", "JTR>130", "JNE Trucking", 1200000),
        row("jne", "JTR", "JNE Trucking", 65000),
        row("jne", "SPS", "Super Speed", 440000),
        row("pos", "PAKETPOS DANGEROUS GOODS", "Pdg", 47000),
        row("anteraja", "DOK", "Anteraja Document", 15680),
        row("sicepat", "GOKIL", "Kargo", 31350),
      ],
    };

    const light = parseRajaOngkirCosts(payload, 1300);
    expect(light.map((rate) => `${rate.courier}:${rate.service}`)).toEqual(["jnt:EZ"]);
    expect(light[0]).toMatchObject({ courierName: "J&T Express", etd: "3 hari" });

    const heavy = parseRajaOngkirCosts(payload, 15000);
    expect(heavy.map((rate) => rate.service)).toEqual(["EZ", "GOKIL", "JTR"]);
  });

  it("merapikan estimasi waktu kirim", () => {
    expect(formatEtd("2-3 day")).toBe("2-3 hari");
    expect(formatEtd("1 day")).toBe("1 hari");
    expect(formatEtd("-")).toBe("");
    expect(formatEtd("0 day")).toBe("Hari ini");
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
