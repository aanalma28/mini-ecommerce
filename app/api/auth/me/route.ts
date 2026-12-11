import { NextResponse } from "next/server";

import { withApiError } from "@/lib/api/handler";
import { toAdminProfile } from "@/lib/auth/profile";
import { requireAuth } from "@/lib/auth/context";
import { toStoreDto } from "@/lib/mappers";

export async function GET() {
  return withApiError(async () => {
    const context = await requireAuth();

    return NextResponse.json({
      admin: toAdminProfile(context.admin),
      store: context.store ? toStoreDto(context.store) : null,
    });
  });
}
