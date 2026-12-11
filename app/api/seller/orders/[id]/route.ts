import { NextResponse, type NextRequest } from "next/server";

import { readJson, withApiError } from "@/lib/api/handler";
import { requireSeller } from "@/lib/auth/context";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AppError } from "@/lib/errors";
import { updateOrderStatus } from "@/lib/repositories/orders";
import { broadcastDashboard } from "@/lib/realtime/broadcast";
import { orderStatusUpdateSchema } from "@/lib/validation/order";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const { store } = await requireSeller();
    const { id } = await context.params;
    const body = orderStatusUpdateSchema.parse(await readJson(request));

    try {
      const order = await updateOrderStatus(id, store.id, body.status);
      await broadcastDashboard({ storeIds: [store.id], platform: true });

      return NextResponse.json({ order });
    } catch (error) {
      if (error instanceof AppError && error.code === "NOT_FOUND") {
        throw new AppError("NOT_FOUND", "Pesanan tidak ditemukan.");
      }

      throw error;
    }
  });
}
