import { NextResponse, type NextRequest } from "next/server";

import { readJson, withApiError } from "@/lib/api/handler";
import { requireSeller } from "@/lib/auth/context";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { toStoreAdminDto } from "@/lib/mappers";
import { updateStoreSettings } from "@/lib/repositories/stores";
import { broadcastDashboard } from "@/lib/realtime/broadcast";
import { storeSettingsSchema } from "@/lib/validation/store";

export async function GET() {
  return withApiError(async () => {
    const { store } = await requireSeller();

    return NextResponse.json({ store: toStoreAdminDto(store) });
  });
}

export async function PUT(request: NextRequest) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const { store } = await requireSeller();
    const input = storeSettingsSchema.parse(await readJson(request));
    const updated = await updateStoreSettings(store.id, input);
    await broadcastDashboard({ storeIds: [store.id], platform: true });

    return NextResponse.json({ store: toStoreAdminDto(updated) });
  });
}
