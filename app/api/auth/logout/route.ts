import { NextResponse, type NextRequest } from "next/server";

import { withApiError } from "@/lib/api/handler";
import { clearAuthCookies, readRefreshToken } from "@/lib/auth/cookies";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { logoutAdminSession } from "@/lib/auth/service";

export async function POST(request: NextRequest) {
  return withApiError(async () => {
    assertSameOrigin(request);
    await logoutAdminSession(readRefreshToken(request));

    const response = NextResponse.json({ ok: true });
    clearAuthCookies(response);

    return response;
  });
}
