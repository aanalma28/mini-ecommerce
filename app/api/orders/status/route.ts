import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { readJson, withApiError } from "@/lib/api/handler";
import { assertRateLimit } from "@/lib/api/rate-limit";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { ORDER_HISTORY_LIMIT } from "@/lib/orders/history";
import { listOrderSummariesByTokens } from "@/lib/repositories/orders";
import { uuidSchema } from "@/lib/validation/common";

const requestSchema = z.object({
  tokens: z.array(uuidSchema).min(1).max(ORDER_HISTORY_LIMIT),
});

/**
 * Status terbaru untuk riwayat pesanan pembeli (tanpa login).
 * Pembeli mengirim token checkout yang tersimpan di localStorage-nya.
 */
export async function POST(request: NextRequest) {
  return withApiError(async () => {
    assertSameOrigin(request);
    await assertRateLimit(request, { scope: "order-status", limit: 30, windowSeconds: 60 });
    const input = requestSchema.parse(await readJson(request));
    const orders = await listOrderSummariesByTokens(input.tokens);

    return NextResponse.json({ orders }, { headers: { "Cache-Control": "no-store" } });
  });
}
