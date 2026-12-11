import { NextResponse, type NextRequest } from "next/server";

import { assertSameOrigin } from "@/lib/auth/csrf";
import { clearAuthCookies, readRefreshToken, setAuthCookies } from "@/lib/auth/cookies";
import { toAdminProfile } from "@/lib/auth/profile";
import { refreshAdminSession } from "@/lib/auth/service";
import { AppError, toErrorResponse } from "@/lib/errors";
import { toStoreDto } from "@/lib/mappers";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const refreshToken = readRefreshToken(request);

    if (!refreshToken) {
      throw new AppError("UNAUTHORIZED", "Sesi tidak ditemukan. Silakan login kembali.");
    }

    const result = await refreshAdminSession(refreshToken);
    const response = NextResponse.json({
      admin: toAdminProfile(result.admin),
      store: result.store ? toStoreDto(result.store) : null,
    });

    setAuthCookies(response, {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    });

    return response;
  } catch (error) {
    const { status, body } = toErrorResponse(error);
    const response = NextResponse.json(body, { status });
    clearAuthCookies(response);

    return response;
  }
}
