import { NextResponse } from "next/server";

import { getServerEnv } from "@/lib/env";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const APP_VERSION = process.env.npm_package_version ?? "0.1.0";

type CheckStatus = "ok" | "error" | "not_configured";

async function checkDependencies(): Promise<{
  database: CheckStatus;
  storage: CheckStatus;
}> {
  let env: ReturnType<typeof getServerEnv>;

  try {
    env = getServerEnv();
  } catch {
    return { database: "not_configured", storage: "not_configured" };
  }

  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return { database: "not_configured", storage: "not_configured" };
  }

  try {
    const supabase = createSupabaseServiceClient();
    const [database, storage] = await Promise.all([
      supabase.from("stores").select("id", { head: true, count: "exact" }).limit(1),
      supabase.storage.from("product-images").list("", { limit: 1 }),
    ]);

    return {
      database: database.error ? "error" : "ok",
      storage: storage.error ? "error" : "ok",
    };
  } catch {
    return { database: "error", storage: "error" };
  }
}

/**
 * Health check operasional: proses hidup, database dapat dibaca, dan bucket
 * storage dapat diakses. Endpoint ini sengaja tidak mengembalikan detail error.
 */
export async function GET() {
  const checks = await checkDependencies();
  const healthy = checks.database === "ok" && checks.storage === "ok";

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      service: "mini-ecommerce",
      version: APP_VERSION,
      timestamp: new Date().toISOString(),
      checks,
    },
    {
      status: healthy ? 200 : 503,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
