import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Client as PgClient } from "pg";

import type { Database } from "@/types/database";

import { assertIntegrationEnv } from "../setup";

let serviceClient: SupabaseClient<Database> | undefined;
let anonClient: SupabaseClient<Database> | undefined;
let pgClient: PgClient | undefined;

const CLIENT_OPTIONS = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
} as const;

function env(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Env ${name} belum diisi.`);
  }

  return value;
}

export function getServiceClient(): SupabaseClient<Database> {
  assertIntegrationEnv();
  serviceClient ??= createClient<Database>(
    env("NEXT_PUBLIC_SUPABASE_URL"),
    env("SUPABASE_SERVICE_ROLE_KEY"),
    CLIENT_OPTIONS,
  );

  return serviceClient;
}

export function getAnonClient(): SupabaseClient<Database> {
  assertIntegrationEnv();
  anonClient ??= createClient<Database>(
    env("NEXT_PUBLIC_SUPABASE_URL"),
    env("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    CLIENT_OPTIONS,
  );

  return anonClient;
}

export async function getPgClient(): Promise<PgClient> {
  assertIntegrationEnv();

  if (!pgClient) {
    pgClient = new PgClient({
      connectionString: env("SUPABASE_DB_URL"),
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 15_000,
    });

    await pgClient.connect();
  }

  return pgClient;
}

export async function closePgClient(): Promise<void> {
  if (pgClient) {
    await pgClient.end();
    pgClient = undefined;
  }
}
