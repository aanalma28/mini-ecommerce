import { NextResponse, type NextRequest } from "next/server";

import { withApiError } from "@/lib/api/handler";
import { assertRateLimit } from "@/lib/api/rate-limit";
import { searchPostalCodes } from "@/lib/repositories/postal-codes";
import { searchDestinations } from "@/lib/shipping/rajaongkir";
import type { PostalCode } from "@/types/domain";

/**
 * Sumber utama kode pos adalah RajaOngkir (Komerce), yang mencakup seluruh
 * Indonesia. Tabel `postal_codes` hanya cadangan bila API tidak tersedia
 * (API key kosong, kuota habis, atau gangguan jaringan).
 */
export async function GET(request: NextRequest) {
  return withApiError(async () => {
    await assertRateLimit(request, { scope: "postal-codes", limit: 60, windowSeconds: 60 });
    const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";

    // Cari ke API hanya untuk kode pos lengkap (5 digit) agar kuota API hemat.
    if (/^\d{5}$/.test(query)) {
      const items: PostalCode[] = (await searchDestinations(query))
        .filter((item) => item.postalCode === query)
        .slice(0, 20)
        .map((item, index) => ({
          id: -(index + 1),
          postal_code: item.postalCode,
          village: item.village,
          district: item.district,
          city: item.city,
          province: item.province,
          city_id: item.id,
        }));

      if (items.length > 0) {
        return NextResponse.json({ items });
      }
    }

    return NextResponse.json({ items: await searchPostalCodes(query) });
  });
}
