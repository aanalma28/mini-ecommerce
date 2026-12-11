import { NextResponse, type NextRequest } from "next/server";

import { readJson, withApiError } from "@/lib/api/handler";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { hashPassword } from "@/lib/auth/password";
import { assertRegistrationAllowed, getRequestIp, recordAuthAttempt } from "@/lib/auth/rate-limit";
import { AppError } from "@/lib/errors";
import { getAdminByEmail } from "@/lib/repositories/admins";
import { registerSeller } from "@/lib/repositories/stores";
import { registerSellerSchema } from "@/lib/validation/store";

export async function POST(request: NextRequest) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const body = registerSellerSchema.parse(await readJson(request));
    const ip = getRequestIp(request);
    await assertRegistrationAllowed(ip);

    const existing = await getAdminByEmail(body.email);

    if (existing) {
      throw new AppError("CONFLICT", "Email sudah terdaftar.");
    }

    const passwordHash = await hashPassword(body.password);
    const storeId = await registerSeller({ ...body, passwordHash });

    await recordAuthAttempt({
      action: "register",
      identifier: body.email,
      ip,
      success: true,
    });

    return NextResponse.json(
      {
        storeId,
        message: "Pendaftaran diterima. Toko menunggu persetujuan superadmin.",
      },
      { status: 201 },
    );
  });
}
