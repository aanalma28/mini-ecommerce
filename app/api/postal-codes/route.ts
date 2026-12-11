import { NextResponse, type NextRequest } from "next/server";

import { withApiError } from "@/lib/api/handler";
import { assertRateLimit } from "@/lib/api/rate-limit";
import { searchPostalCodes } from "@/lib/repositories/postal-codes";

export async function GET(request: NextRequest) {
  return withApiError(async () => {
    await assertRateLimit(request, { scope: "postal-codes", limit: 60, windowSeconds: 60 });
    const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
    const results = await searchPostalCodes(query);

    return NextResponse.json({ items: results });
  });
}
