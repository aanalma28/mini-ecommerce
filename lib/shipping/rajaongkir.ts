import "server-only";

export type ShippingRate = {
  courier: string;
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

type RajaOngkirCity = {
  city_id: string;
  city_name: string;
  province: string;
  type: string;
  postal_code?: string;
};

const CITY_TTL_MS = 24 * 60 * 60 * 1000;
const RATE_TTL_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 6_000;

let cityCache: { at: number; cities: RajaOngkirCity[] } | null = null;
let cityPromise: Promise<RajaOngkirCity[]> | null = null;
const rateCache = new Map<string, { at: number; result: ShippingRatesResult }>();

function config(): { key: string; baseUrl: string } | null {
  const key = process.env.RAJAONGKIR_SHIPPING_COST_API_KEY;
  const baseUrl =
    process.env.RAJAONGKIR_BASE_URL?.replace(/\/+$/, "") ?? "https://api.rajaongkir.com/starter";

  return key ? { key, baseUrl } : null;
}

export function normalizeCityName(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b(kota|kabupaten|kab\.?|administrasi|adm\.?)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function parseRajaOngkirCities(payload: unknown): RajaOngkirCity[] {
  const results = (payload as { rajaongkir?: { results?: unknown } } | null)?.rajaongkir?.results;

  if (!Array.isArray(results)) {
    return [];
  }

  return results
    .filter(
      (row): row is Record<string, unknown> =>
        typeof row === "object" && row !== null && "city_id" in row && "city_name" in row,
    )
    .map((row) => ({
      city_id: String(row.city_id),
      city_name: String(row.city_name),
      province: String(row.province ?? ""),
      type: String(row.type ?? ""),
      postal_code: row.postal_code ? String(row.postal_code) : undefined,
    }));
}

export function parseRajaOngkirCosts(payload: unknown, courierFallback = ""): ShippingRate[] {
  const results = (payload as { rajaongkir?: { results?: unknown } } | null)?.rajaongkir?.results;

  if (!Array.isArray(results)) {
    return [];
  }

  const rates: ShippingRate[] = [];

  for (const rawResult of results) {
    if (typeof rawResult !== "object" || rawResult === null) {
      continue;
    }

    const result = rawResult as Record<string, unknown>;
    const costs = Array.isArray(result.costs) ? result.costs : [];
    const courier = String(result.code ?? courierFallback).toLowerCase();

    for (const rawCost of costs) {
      if (typeof rawCost !== "object" || rawCost === null) {
        continue;
      }

      const cost = rawCost as Record<string, unknown>;
      const values = Array.isArray(cost.cost) ? cost.cost : [];
      const first = values[0] as Record<string, unknown> | undefined;
      const value = Number(first?.value);

      if (!Number.isFinite(value) || value < 0) {
        continue;
      }

      rates.push({
        courier,
        service: String(cost.service ?? ""),
        description: String(cost.description ?? ""),
        cost: value,
        etd: String(first?.etd ?? ""),
      });
    }
  }

  return rates.filter((rate) => rate.service.length > 0).sort((a, b) => a.cost - b.cost);
}

async function fetchJson(url: string, init: RequestInit, key: string): Promise<unknown> {
  const headers = new Headers(init.headers);
  headers.set("key", key);

  const response = await fetch(url, {
    ...init,
    headers,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`RajaOngkir HTTP ${response.status}`);
  }

  return response.json();
}

async function getCities(): Promise<RajaOngkirCity[]> {
  if (cityCache && Date.now() - cityCache.at < CITY_TTL_MS) {
    return cityCache.cities;
  }

  if (cityPromise) {
    return cityPromise;
  }

  cityPromise = (async () => {
    const cfg = config();

    if (!cfg) {
      return [];
    }

    try {
      const payload = await fetchJson(`${cfg.baseUrl}/city`, { method: "GET" }, cfg.key);
      const cities = parseRajaOngkirCities(payload);

      if (cities.length > 0) {
        cityCache = { at: Date.now(), cities };
      }

      return cities;
    } catch (error) {
      console.error("Gagal mengambil daftar kota RajaOngkir:", error);
      return [];
    }
  })();

  try {
    return await cityPromise;
  } finally {
    cityPromise = null;
  }
}

export async function resolveCityId(input: {
  cityId?: string | null;
  cityName?: string | null;
  province?: string | null;
}): Promise<string | null> {
  if (input.cityId) {
    return input.cityId;
  }

  if (!input.cityName) {
    return null;
  }

  const cities = await getCities();
  const target = normalizeCityName(input.cityName);
  const province = input.province ? normalizeCityName(input.province) : "";

  const matches = cities.filter((city) => {
    const cityName = normalizeCityName(city.city_name);
    const provinceName = normalizeCityName(city.province);

    return cityName === target && (!province || provinceName === province);
  });

  return matches[0]?.city_id ?? null;
}

function couriers(): string[] {
  return (process.env.RAJAONGKIR_COURIERS ?? "jne,tiki,pos")
    .split(",")
    .map((courier) => courier.trim().toLowerCase())
    .filter((courier) => /^[a-z0-9]+$/.test(courier));
}

export async function getShippingRates(input: {
  originCityId?: string | null;
  originCity?: string | null;
  originProvince?: string | null;
  destinationCityId?: string | null;
  destinationCity?: string | null;
  destinationProvince?: string | null;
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

  const [originCityId, destinationCityId] = await Promise.all([
    resolveCityId({
      cityId: input.originCityId,
      cityName: input.originCity,
      province: input.originProvince,
    }),
    resolveCityId({
      cityId: input.destinationCityId,
      cityName: input.destinationCity,
      province: input.destinationProvince,
    }),
  ]);

  if (!originCityId || !destinationCityId) {
    return {
      rates: [],
      pending: true,
      message: "Kota asal/tujuan belum dikenali. Ongkir dikonfirmasi penjual.",
    };
  }

  const weight = Math.max(1, Math.min(100_000, Math.ceil(input.weightGrams) || 1));
  const cacheKey = `${originCityId}:${destinationCityId}:${weight}`;
  const cached = rateCache.get(cacheKey);

  if (cached && Date.now() - cached.at < RATE_TTL_MS) {
    return cached.result;
  }

  const rates: ShippingRate[] = [];
  const courierResults = await Promise.all(
    couriers().map(async (courier) => {
      try {
        const payload = await fetchJson(
          `${cfg.baseUrl}/cost`,
          {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
              origin: originCityId,
              destination: destinationCityId,
              weight: String(weight),
              courier,
            }).toString(),
          },
          cfg.key,
        );

        return parseRajaOngkirCosts(payload, courier);
      } catch (error) {
        console.error(`Gagal mengambil ongkir ${courier}:`, error);
        return [];
      }
    }),
  );

  for (const result of courierResults) {
    rates.push(...result);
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
