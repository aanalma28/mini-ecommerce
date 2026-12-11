import { NextResponse, type NextRequest } from "next/server";

import { readJson, withApiError } from "@/lib/api/handler";
import { requireAuth } from "@/lib/auth/context";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { changePasswordSchema } from "@/lib/auth/schemas";
import { changeAdminPassword } from "@/lib/auth/service";

export async function POST(request: NextRequest) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const context = await requireAuth();
    const body = changePasswordSchema.parse(await readJson(request));

    await changeAdminPassword({
      adminId: context.admin.id,
      sessionId: context.sessionId,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
    });

    return NextResponse.json({ ok: true });
  });
}
