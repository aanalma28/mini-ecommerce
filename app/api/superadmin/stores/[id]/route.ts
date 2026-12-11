import { NextResponse, type NextRequest } from "next/server";

import { readJson, withApiError } from "@/lib/api/handler";
import { requireSuperadmin } from "@/lib/auth/context";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AppError } from "@/lib/errors";
import { toStoreAdminDto } from "@/lib/mappers";
import { getStoreById, setStoreRejectionReason, setStoreStatus } from "@/lib/repositories/stores";
import { broadcastDashboard } from "@/lib/realtime/broadcast";
import { setStoreStatusSchema } from "@/lib/validation/store";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return withApiError(async () => {
    const superadmin = await requireSuperadmin();
    assertSameOrigin(request);

    const { id } = await context.params;
    const body = setStoreStatusSchema.parse(await readJson(request));
    const store = await getStoreById(id);

    if (!store) {
      throw new AppError("NOT_FOUND", "Toko tidak ditemukan.");
    }

    if (body.status === "active" && (!store.origin_city || !store.origin_postal_code)) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Lengkapi kota dan kode pos asal toko sebelum menyetujui.",
      );
    }

    await setStoreStatus(id, body.status, superadmin.admin.id);

    if (body.status === "active") {
      await setStoreRejectionReason(id, null);
    } else if (body.rejectionReason !== undefined) {
      await setStoreRejectionReason(id, body.rejectionReason ?? null);
    }

    const updated = await getStoreById(id);

    if (!updated) {
      throw new AppError("NOT_FOUND", "Toko tidak ditemukan setelah pembaruan.");
    }

    await broadcastDashboard({ storeIds: [updated.id], platform: true });

    return NextResponse.json({ store: toStoreAdminDto(updated) });
  });
}
