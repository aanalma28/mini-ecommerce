import { z } from "zod";

const httpUrl = z.url().refine(
  (value) => {
    const protocol = new URL(value).protocol;

    return protocol === "http:" || protocol === "https:";
  },
  { message: "URL harus memakai http:// atau https://" },
);

const optionalString = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().min(1).optional(),
);

const optionalHttpUrl = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  httpUrl.optional(),
);

const optionalUrl = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.url().optional(),
);

/**
 * Variabel lingkungan sisi server.
 *
 * Nilai Supabase, JWT, dan RajaOngkir sengaja opsional pada Segmen 1 agar
 * aplikasi dapat dijalankan sebelum project Supabase dibuat. Modul yang
 * membutuhkannya wajib memanggil `assertSupabaseEnv()` (Segmen 2).
 */
export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: httpUrl.default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: optionalHttpUrl,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalString,
  SUPABASE_SERVICE_ROLE_KEY: optionalString,
  SUPABASE_DB_URL: optionalUrl,
  ADMIN_JWT_SECRET: optionalString,
  RAJAONGKIR_SHIPPING_COST_API_KEY: optionalString,
  RAJAONGKIR_BASE_URL: optionalHttpUrl,
  RAJAONGKIR_COURIERS: optionalString,
  CRON_SECRET: optionalString,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Parse dan validasi env tanpa membaca cache. Dipakai juga oleh unit test. */
export function parseServerEnv(
  source: Record<string, string | undefined> = process.env,
): ServerEnv {
  return serverEnvSchema.parse(source);
}

let cachedEnv: ServerEnv | undefined;

/** Env server yang sudah divalidasi dan di-cache selama proses hidup. */
export function getServerEnv(): ServerEnv {
  cachedEnv ??= parseServerEnv();
  return cachedEnv;
}

/** Reset cache env. Hanya untuk test. */
export function resetServerEnvCache(): void {
  cachedEnv = undefined;
}

export function isSupabaseConfigured(): boolean {
  const env = getServerEnv();

  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL &&
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function isSupabasePublicConfigured(): boolean {
  const env = getServerEnv();

  return Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
