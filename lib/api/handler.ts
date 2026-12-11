import { NextResponse } from "next/server";

import { AppError, toErrorResponse } from "@/lib/errors";

export async function withApiError(handler: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await handler();
  } catch (error) {
    const { status, body } = toErrorResponse(error);
    const response = NextResponse.json(body, { status });

    if (
      error instanceof AppError &&
      error.details &&
      typeof error.details === "object" &&
      "retryAfterSeconds" in error.details
    ) {
      const retryAfter = Number(error.details.retryAfterSeconds);

      if (Number.isFinite(retryAfter) && retryAfter > 0) {
        response.headers.set("Retry-After", String(Math.ceil(retryAfter)));
      }
    }

    return response;
  }
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError("VALIDATION_ERROR", "Body JSON tidak valid.");
  }
}
