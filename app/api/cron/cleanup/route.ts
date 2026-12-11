import { NextResponse, type NextRequest } from "next/server";

import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;

  return Boolean(secret) && request.headers.get("authorization") === `Bearer ${secret}`;
}

/**
 * Pembersihan data operasional. Dipanggil Vercel Cron dengan CRON_SECRET.
 * Retensi disesuaikan PRD: auth attempt 90 hari, bucket rate limit 1 hari,
 * sesi kedaluwarsa 30 hari.
 */
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createSupabaseServiceClient();
  const now = Date.now();
  const rateCutoff = new Date(now - 24 * 60 * 60 * 1000).toISOString();
  const authCutoff = new Date(now - 90 * 24 * 60 * 60 * 1000).toISOString();
  const sessionCutoff = new Date(now - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [rateLimit, authAttempts, expiredSessions, revokedSessions] = await Promise.all([
    supabase.from("rate_limit_buckets").delete().lt("updated_at", rateCutoff),
    supabase.from("auth_attempts").delete().lt("created_at", authCutoff),
    supabase.from("admin_sessions").delete().lt("expires_at", sessionCutoff),
    supabase.from("admin_sessions").delete().lt("revoked_at", sessionCutoff),
  ]);

  const error =
    rateLimit.error ?? authAttempts.error ?? expiredSessions.error ?? revokedSessions.error;

  if (error) {
    console.error("Cron cleanup gagal:", error.message);

    return NextResponse.json({ error: "Cleanup gagal" }, { status: 500 });
  }

  return NextResponse.json(
    {
      status: "ok",
      cleanedAt: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
