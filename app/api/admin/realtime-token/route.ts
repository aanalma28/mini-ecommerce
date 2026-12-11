import { NextResponse, type NextRequest } from "next/server";

import { withApiError } from "@/lib/api/handler";
import { assertRateLimit } from "@/lib/api/rate-limit";
import { requireAuth } from "@/lib/auth/context";
import { platformRealtimeTopic, storeRealtimeTopic } from "@/lib/realtime/topics";

export async function GET(request: NextRequest) {
  return withApiError(async () => {
    const context = await requireAuth();
    await assertRateLimit(request, {
      scope: "realtime-token",
      limit: 60,
      windowSeconds: 60,
      subject: context.admin.id,
    });
    const topic =
      context.role === "superadmin"
        ? platformRealtimeTopic()
        : storeRealtimeTopic(context.store?.id ?? "");

    return NextResponse.json({ topic, intervalMs: 15_000 });
  });
}
