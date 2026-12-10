import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const APP_VERSION = process.env.npm_package_version ?? "0.1.0";

/**
 * Health check sederhana. Mulai Segmen 2 endpoint ini juga akan memeriksa
 * koneksi database dan storage Supabase.
 */
export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "mini-ecommerce",
      version: APP_VERSION,
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
