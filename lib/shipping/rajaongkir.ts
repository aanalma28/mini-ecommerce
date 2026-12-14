import "server-only";

import { etdMinDays } from "./etd";

/**
 * Integrasi ongkir RajaOngkir versi Komerce (https://rajaongkir.komerce.id/api/v1).
 *
 * API lama `api.rajaongkir.com` (starter/basic/pro) sudah dimatikan, jadi
 * lokasi asal/tujuan kini di-resolve lewat kode pos ke ID destinasi Komerce,
 * lalu ongkir dihitung lewat `/calculate/domestic-cost`.
 */

export type ShippingRate = {
  courier: string;
  /** Nama kurir untuk ditampilkan, mis. "J&T Express". */
  courierName: string;
  service: string;
  description: string;
  cost: number;
  etd: string;
};

export type ShippingRatesResult = {
  rates: ShippingRate[];
  pending: boolean;
  message?: string;
};

export type KomerceDestination = {
  id: string;
  village: string;
  district: string;
  city: string;
  province: string;
  postalCode: string;
};

const DEFAULT_BASE_URL = "https://rajaongkir.komerce.id/api/v1";
const DESTINATION_TTL_MS = 24 * 60 * 60 * 1000;
const RATE_TTL_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8_000;

/** Kurir yang diterima endpoint Komerce. Kode lain membuat seluruh request ditolak (422). */
const SUPPORTED_COURIERS = new Set([
  "jne",
  "jnt",
  "sicepat",
  "anteraja",
  "ide",
  "pos",
  "tiki",
  "wahana",
  "lion",
  "sap",
  "spx",
  "ninja",
  "ncs",
  "rex",
  "rpx",
  "sentral",
  "star",
]);
const DEFAULT_COURIERS = "jne,jnt,sicepat,anteraja,ide,pos,tiki,wahana,lion,sap,spx,ninja";

/** Layanan truk/kargo baru masuk akal di atas berat ini. */
export const CARGO_MIN_WEIGHT_GRAMS = 10_000;

const COURIER_NAMES: Record<string, string> = {
  jne: "JNE",
  jnt: "J&T Express",
  sicepat: "SiCepat",
  anteraja: "AnterAja",
  ide: "ID Express",
  pos: "POS Indonesia",
  tiki: "TIKI",
  wahana: "Wahana",
  lion: "Lion Parcel",
  sap: "SAP Express",
  spx: "Shopee Express",
  ninja: "Ninja Xpress",
  ncs: "NCS",
  rex: "REX",
  rpx: "RPX",
  sentral: "Sentral Cargo",
  star: "Star Cargo",
};

const destinationCache = new Map<string, { at: number; items: KomerceDestination[] }>();
const destinationPromises = new Map<string, Promise<KomerceDestination[]>>();
const rateCache = new Map<string, { at: number; result: ShippingRatesResult }>();
let warnedLegacyUrl = false;

function config(): { key: string; baseUrl: string } | null {
  const key = process.env.RAJAONGKIR_SHIPPING_COST_API_KEY;

  if (!key) {
    return null;
  }

  let baseUrl = process.env.RAJAONGKIR_BASE_URL?.trim().replace(/\/+$/, "") || DEFAULT_BASE_URL;

  // Endpoint lama sudah tidak aktif; pakai endpoint Komerce agar tidak gagal diam-diam.
  if (/api\.rajaongkir\.com/i.test(baseUrl)) {
    if (!warnedLegacyUrl) {
      console.warn(
        `RAJAONGKIR_BASE_URL (${baseUrl}) adalah endpoint lama yang sudah dimatikan. Memakai ${DEFAULT_BASE_URL}.`,
      );
      warnedLegacyUrl = true;
    }
    baseUrl = DEFAULT_BASE_URL;
  }

  return { key, baseUrl };
}

export function isShippingConfigured(): boolean {
  return config() !== null;
}

export function normalizeRegionName(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b(kota|kabupaten|kab\.?|administrasi|adm\.?|kelurahan|desa|kecamatan)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** "SUMUR BANDUNG" → "Sumur Bandung" */
export function toTitleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/(^|[\s\-(/.])([a-z])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase())
    .replace(/\(([^)]+)\)/g, (_, abbr: string) => `(${abbr.toUpperCase()})`);
}

function dataOf(payload: unknown): unknown {
  return (payload as { data?: unknown } | null)?.data;
}

export function parseKomerceDestinations(payload: unknown): KomerceDestination[] {
  const data = dataOf(payload);

  if (!Array.isArray(data)) {
    return [];
  }

  return data
    .filter(
      (row): row is Record<string, unknown> =>
        typeof row === "object" && row !== null && "id" in row && "zip_code" in row,
    )
    .map((row) => ({
      id: String(row.id),
      village: toTitleCase(String(row.subdistrict_name ?? "")),
      district: toTitleCase(String(row.district_name ?? "")),
      city: toTitleCase(String(row.city_name ?? "")),
      // "DKI JAKARTA" → "DKI Jakarta", "DI YOGYAKARTA" → "DI Yogyakarta"
      province: toTitleCase(String(row.province_name ?? "")).replace(/^(Dki|Di)\b/, (abbr) =>
        abbr.toUpperCase(),
      ),
      postalCode: String(row.zip_code ?? ""),
    }))
    .filter((row) => /^\d{5}$/.test(row.postalCode));
}

/**
 * Saring layanan yang tidak cocok untuk paket belanja biasa: kirim motor,
 * barang berbahaya/berharga, dokumen, kurir khusus (JNE SPS), dan truk/kargo
 * untuk paket ringan. Tanpa saringan ini pembeli melihat opsi ratusan ribu
 * sampai jutaan rupiah untuk hoodie atau sepatu.
 */
export function isRelevantService(
  rate: Pick<ShippingRate, "courier" | "service" | "description">,
  weightGrams: number,
): boolean {
  const service = rate.service.trim().toUpperCase();
  const text = `${rate.service} ${rate.description}`.toLowerCase();

  if (
    /motor|\d{2,4}\s*cc\b/.test(text) ||
    /^T\d{2}$/.test(service) ||
    /^JTR\s*[<>]/.test(service)
  ) {
    return false;
  }

  if (/dangerous|valuable/.test(text) || /\b(dok|dokumen|document)\b/.test(text)) {
    return false;
  }

  if (rate.courier === "jne" && service === "SPS") {
    return false;
  }

  if (
    weightGrams < CARGO_MIN_WEIGHT_GRAMS &&
    (/truck|trucking|kargo|cargo/.test(text) || /^(JTR|TRC|GOKIL)$/.test(service))
  ) {
    return false;
  }

  return true;
}

/** "3 day" → "3 hari", "2-3 day" → "2-3 hari", "-" → "". */
export function formatEtd(raw: unknown): string {
  const value = String(raw ?? "").trim();

  if (!value || value === "-") {
    return "";
  }

  const days = value.replace(/\s*(days?|hari)\s*$/i, "").replace(/\s+/g, "");

  if (days === "0") {
    return "Hari ini";
  }

  return /^\d+(-\d+)?$/.test(days) ? `${days} hari` : value;
}

export function parseRajaOngkirCosts(payload: unknown, weightGrams = 0): ShippingRate[] {
  const data = dataOf(payload);

  if (!Array.isArray(data)) {
    return [];
  }

  const rates = new Map<string, ShippingRate>();

  for (const raw of data) {
    if (typeof raw !== "object" || raw === null) {
      continue;
    }

    const row = raw as Record<string, unknown>;
    const cost = Number(row.cost);
    const service = String(row.service ?? "").trim();
    const courier = String(row.code ?? "").toLowerCase();

    if (!service || !Number.isFinite(cost) || cost <= 0) {
      continue;
    }

    const rate: ShippingRate = {
      courier,
      courierName: COURIER_NAMES[courier] ?? String(row.name ?? courier.toUpperCase()),
      service,
      description: String(row.description ?? ""),
      cost,
      etd: formatEtd(row.etd),
    };

    if (!isRelevantService(rate, weightGrams)) {
      continue;
    }

    const key = `${courier}|${service}`;
    const existing = rates.get(key);

    if (!existing || rate.cost < existing.cost) {
      rates.set(key, rate);
    }
  }

  return [...rates.values()].sort(
    (a, b) => a.cost - b.cost || etdMinDays(a.etd) - etdMinDays(b.etd),
  );
}

async function fetchJson(url: string, init: RequestInit, key: string): Promise<unknown> {
  const headers = new Headers(init.headers);
  headers.set("key", key);

  const response = await fetch(url, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`RajaOngkir HTTP ${response.status} ${body.slice(0, 200)}`);
  }

  return response.json();
}

/** Cari destinasi Komerce (kode pos / nama wilayah). Hasil di-cache 24 jam. */
export async function searchDestinations(query: string): Promise<KomerceDestination[]> {
  const term = query.trim().toLowerCase();
  const cfg = config();

  if (!cfg || term.length < 3) {
    return [];
  }

  const cached = destinationCache.get(term);

  if (cached && Date.now() - cached.at < DESTINATION_TTL_MS) {
    return cached.items;
  }

  const inflight = destinationPromises.get(term);

  if (inflight) {
    return inflight;
  }

  const promise = (async () => {
    try {
      const url = new URL(`${cfg.baseUrl}/destination/domestic-destination`);
      url.searchParams.set("search", term);
      url.searchParams.set("limit", "20");
      url.searchParams.set("offset", "0");

      const items = parseKomerceDestinations(
        await fetchJson(url.toString(), { method: "GET" }, cfg.key),
      );
      destinationCache.set(term, { at: Date.now(), items });

      return items;
    } catch (error) {
      console.error("Gagal mencari destinasi RajaOngkir:", error);
      return [];
    }
  })();

  destinationPromises.set(term, promise);

  try {
    return await promise;
  } finally {
    destinationPromises.delete(term);
  }
}

/** Ubah kode pos (+ nama kelurahan/kecamatan bila ada) menjadi ID destinasi Komerce. */
export async function resolveDestinationId(input: {
  postalCode?: string | null;
  village?: string | null;
  district?: string | null;
  fallbackId?: string | null;
}): Promise<string | null> {
  const postalCode = input.postalCode?.trim();

  if (postalCode && /^\d{5}$/.test(postalCode)) {
    const candidates = (await searchDestinations(postalCode)).filter(
      (item) => item.postalCode === postalCode,
    );

    if (candidates.length > 0) {
      const village = input.village ? normalizeRegionName(input.village) : "";
      const district = input.district ? normalizeRegionName(input.district) : "";

      const match =
        (village &&
          candidates.find(
            (item) =>
              normalizeRegionName(item.village) === village &&
              (!district || normalizeRegionName(item.district) === district),
          )) ||
        (district && candidates.find((item) => normalizeRegionName(item.district) === district)) ||
        candidates[0];

      return match.id;
    }
  }

  return input.fallbackId && /^\d+$/.test(input.fallbackId) ? input.fallbackId : null;
}

function couriers(): string[] {
  const configured = (process.env.RAJAONGKIR_COURIERS?.trim() || DEFAULT_COURIERS)
    .split(/[,:]/)
    .map((courier) => courier.trim().toLowerCase())
    .filter((courier) => SUPPORTED_COURIERS.has(courier));

  const unique = [...new Set(configured)];
  return unique.length > 0 ? unique : DEFAULT_COURIERS.split(",");
}

export async function getShippingRates(input: {
  originPostalCode?: string | null;
  originDistrict?: string | null;
  originId?: string | null;
  destinationPostalCode?: string | null;
  destinationVillage?: string | null;
  destinationDistrict?: string | null;
  weightGrams: number;
}): Promise<ShippingRatesResult> {
  const cfg = config();

  if (!cfg) {
    return {
      rates: [],
      pending: true,
      message: "Ongkir dikonfirmasi penjual.",
    };
  }

  const [originId, destinationId] = await Promise.all([
    resolveDestinationId({
      postalCode: input.originPostalCode,
      district: input.originDistrict,
      fallbackId: input.originId,
    }),
    resolveDestinationId({
      postalCode: input.destinationPostalCode,
      village: input.destinationVillage,
      district: input.destinationDistrict,
    }),
  ]);

  if (!originId || !destinationId) {
    return {
      rates: [],
      pending: true,
      message: !originId
        ? "Lokasi asal toko belum dikenali. Ongkir dikonfirmasi penjual."
        : "Kode pos tujuan belum dikenali. Ongkir dikonfirmasi penjual.",
    };
  }

  const weight = Math.max(1, Math.min(100_000, Math.ceil(input.weightGrams) || 1));
  const courierList = couriers();
  const cacheKey = `${originId}:${destinationId}:${weight}:${courierList.join(":")}`;
  const cached = rateCache.get(cacheKey);

  if (cached && Date.now() - cached.at < RATE_TTL_MS) {
    return cached.result;
  }

  let rates: ShippingRate[] = [];

  try {
    const payload = await fetchJson(
      `${cfg.baseUrl}/calculate/domestic-cost`,
      {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          origin: originId,
          destination: destinationId,
          weight: String(weight),
          courier: courierList.join(":"),
          price: "lowest",
        }).toString(),
      },
      cfg.key,
    );
    rates = parseRajaOngkirCosts(payload, weight);
  } catch (error) {
    console.error("Gagal mengambil ongkir RajaOngkir:", error);
    // Jangan cache kegagalan jaringan agar percobaan berikutnya bisa berhasil.
    return {
      rates: [],
      pending: true,
      message: "Ongkir belum tersedia. Dikonfirmasi penjual via WhatsApp.",
    };
  }

  const result: ShippingRatesResult =
    rates.length > 0
      ? { rates, pending: false }
      : {
          rates: [],
          pending: true,
          message: "Ongkir belum tersedia. Dikonfirmasi penjual via WhatsApp.",
        };

  rateCache.set(cacheKey, { at: Date.now(), result });

  return result;
}
