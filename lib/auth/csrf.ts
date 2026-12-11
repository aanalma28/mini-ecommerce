import type { NextRequest } from "next/server";

import { AppError } from "@/lib/errors";

/**
 * Proteksi CSRF sederhana: request mutasi harus berasal dari origin aplikasi.
 * Cookie SameSite=Lax menjadi lapisan tambahan.
 */
export function assertSameOrigin(request: NextRequest): void {
  const origin = request.headers.get("origin");

  if (!origin) {
    throw new AppError("FORBIDDEN", "Permintaan tidak memiliki origin yang valid.");
  }

  const allowed = new Set<string>([request.nextUrl.origin]);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const protocol =
    request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");

  if (host) {
    allowed.add(`${protocol}://${host}`);
  }

  if (process.env.NEXT_PUBLIC_APP_URL) {
    try {
      allowed.add(new URL(process.env.NEXT_PUBLIC_APP_URL).origin);
    } catch {
      // Env tidak valid; origin request tetap dipakai.
    }
  }

  if (!allowed.has(origin)) {
    throw new AppError("FORBIDDEN", "Origin permintaan tidak diizinkan.");
  }
}
