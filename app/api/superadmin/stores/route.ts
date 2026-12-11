import { NextResponse, type NextRequest } from "next/server";

import { withApiError } from "@/lib/api/handler";
import { requireSuperadmin } from "@/lib/auth/context";
import { toStoreAdminDto } from "@/lib/mappers";
import { listStoresForAdmin } from "@/lib/repositories/stores";
import { storeListQuerySchema } from "@/lib/validation/store";

export async function GET(request: NextRequest) {
  return withApiError(async () => {
    await requireSuperadmin();
    const query = storeListQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );
    const stores = await listStoresForAdmin(query);

    return NextResponse.json({
      items: stores.items.map(toStoreAdminDto),
      total: stores.total,
      page: stores.page,
      perPage: stores.perPage,
    });
  });
}
