import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { getServerEnv } from "@/lib/env";
import type { Database } from "@/types/database";

const CLIENT_OPTIONS = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
  global: {
    headers: {
      "X-Client-Info": "mini-ecommerce-server",
    },
  },
} as const;

function requireUrl(): string {
  const url = getServerEnv().NEXT_PUBLIC_SUPABASE_URL;

  if (!url) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL belum diisi.");
  }

  return url;
}

/**
 * Client dengan service role. HANYA boleh dipakai di server.
 * Melewati RLS, jadi setiap query wajib memfilter store_id secara eksplisit.
 */
export function createSupabaseServiceClient(): SupabaseClient<Database> {
  const key = getServerEnv().SUPABASE_SERVICE_ROLE_KEY;

  if (!key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY belum diisi.");
  }

  return createClient<Database>(requireUrl(), key, CLIENT_OPTIONS);
}

/**
 * Client anon untuk pembacaan publik. RLS tetap berlaku, sehingga hanya
 * toko/produk aktif yang terlihat.
 */
export function createSupabasePublicClient(): SupabaseClient<Database> {
  const key = getServerEnv().NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi.");
  }

  return createClient<Database>(requireUrl(), key, CLIENT_OPTIONS);
}
