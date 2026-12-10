import { config as loadDotenv } from "dotenv";

loadDotenv({ path: ".env.local", quiet: true });

const REQUIRED_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "SUPABASE_DB_URL",
] as const;

if (process.env.ALLOW_DB_TESTS === "1" && process.env.NODE_ENV === "production") {
  throw new Error("Integration test tidak boleh dijalankan dengan NODE_ENV=production.");
}

/**
 * Integration test berjalan di database utama dengan aturan:
 * - wajib ALLOW_DB_TESTS=1
 * - menolak NODE_ENV=production
 * - data uji memakai prefix unik dan dibersihkan di afterAll
 */
export const integrationEnabled =
  process.env.ALLOW_DB_TESTS === "1" && process.env.NODE_ENV !== "production";

export function assertIntegrationEnv(): void {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Integration test tidak boleh dijalankan di production.");
  }

  if (process.env.ALLOW_DB_TESTS !== "1") {
    throw new Error("Set ALLOW_DB_TESTS=1 untuk menjalankan integration test.");
  }

  const missing = REQUIRED_KEYS.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(`Env integration test belum lengkap: ${missing.join(", ")}`);
  }
}
