import { NextResponse, type NextRequest } from "next/server";

import { withApiError } from "@/lib/api/handler";
import { requireSeller } from "@/lib/auth/context";
import { listOrdersByStore } from "@/lib/repositories/orders";
import { orderListQuerySchema } from "@/lib/validation/order";

export async function GET(request: NextRequest) {
  return withApiError(async () => {
    const { store } = await requireSeller();
    const query = orderListQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );
    const orders = await listOrdersByStore(store.id, {
      status: query.status,
      page: query.page,
      perPage: query.perPage,
    });

    return NextResponse.json(orders);
  });
}
