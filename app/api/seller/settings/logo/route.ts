import { NextResponse, type NextRequest } from "next/server";

import { withApiError } from "@/lib/api/handler";
import { requireSeller } from "@/lib/auth/context";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AppError } from "@/lib/errors";
import { updateStoreLogo } from "@/lib/repositories/stores";
import { broadcastDashboard } from "@/lib/realtime/broadcast";
import { deleteProductImageObject } from "@/lib/storage/product-images";
import { uploadStoreLogo } from "@/lib/storage/store-assets";

function storagePathFromUrl(url: string | null): string | null {
  if (!url) {
    return null;
  }

  const marker = "/product-images/";
  const index = url.indexOf(marker);

  if (index < 0) {
    return null;
  }

  return url.slice(index + marker.length).split("?")[0] ?? null;
}

export async function POST(request: NextRequest) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const { store } = await requireSeller();
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new AppError("VALIDATION_ERROR", "File logo wajib dikirim.");
    }

    const uploaded = await uploadStoreLogo({ storeId: store.id, file });
    const oldPath = storagePathFromUrl(store.logo_url);

    try {
      const updated = await updateStoreLogo(store.id, uploaded.url);

      if (oldPath) {
        await deleteProductImageObject(oldPath);
      }

      await broadcastDashboard({ storeIds: [store.id], platform: true });

      return NextResponse.json({ url: updated.logo_url });
    } catch (error) {
      await deleteProductImageObject(uploaded.storagePath);
      throw error;
    }
  });
}
