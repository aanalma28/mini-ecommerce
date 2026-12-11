import { NextResponse, type NextRequest } from "next/server";

import { readJson, withApiError } from "@/lib/api/handler";
import { setAuthCookies } from "@/lib/auth/cookies";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { toAdminProfile } from "@/lib/auth/profile";
import { getRequestIp } from "@/lib/auth/rate-limit";
import { loginSchema } from "@/lib/auth/schemas";
import { loginAdmin } from "@/lib/auth/service";
import { toStoreDto } from "@/lib/mappers";

export async function POST(request: NextRequest) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const body = loginSchema.parse(await readJson(request));
    const result = await loginAdmin({
      email: body.email,
      password: body.password,
      ip: getRequestIp(request),
      userAgent: request.headers.get("user-agent"),
    });

    const response = NextResponse.json({
      admin: toAdminProfile(result.admin),
      store: result.store ? toStoreDto(result.store) : null,
    });

    setAuthCookies(response, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    });

    return response;
  });
}
