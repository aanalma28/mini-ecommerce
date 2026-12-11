import "server-only";

import { createHash } from "node:crypto";

import type { NextRequest } from "next/server";

import { AppError, mapSupabaseError } from "@/lib/errors";
import { getRequestIp } from "@/lib/auth/rate-limit";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export type RateLimitInput = {
  scope: string;
  limit: number;
  windowSeconds: number;
  subject?: string;
};

/**
 * Fixed-window rate limit yang dibagi antar instance serverless.
 * Key di-hash agar IP/subject tidak tersimpan mentah di database.
 */
export async function assertRateLimit(request: NextRequest, input: RateLimitInput): Promise<void> {
  const ip = getRequestIp(request) ?? "unknown";
  const identity = input.subject ? `${ip}:${input.subject}` : ip;
  const key = `${input.scope}:${createHash("sha256").update(identity).digest("hex")}`;
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase.rpc("consume_rate_limit", {
    p_key: key,
    p_limit: input.limit,
    p_window_seconds: input.windowSeconds,
  });

  if (error) {
    throw mapSupabaseError(error, "Gagal memeriksa batas permintaan.");
  }

  const bucket = data?.[0];

  if (!bucket) {
    throw new AppError("INTERNAL", "Gagal memeriksa batas permintaan.");
  }

  if (!bucket.allowed) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((new Date(bucket.reset_at).getTime() - Date.now()) / 1000),
    );

    throw new AppError("RATE_LIMITED", "Terlalu banyak permintaan. Coba lagi sebentar.", {
      retryAfterSeconds,
    });
  }
}
