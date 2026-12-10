const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("id-ID");

/** Format angka rupiah tanpa desimal, mis. 60000 → "Rp 60.000". */
export function formatIDR(value: number): string {
  if (!Number.isFinite(value)) {
    throw new RangeError("Nilai yang diformat harus berupa angka finite.");
  }

  return idrFormatter.format(value);
}

/** Format angka umum dengan pemisah ribuan Indonesia. */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    throw new RangeError("Nilai yang diformat harus berupa angka finite.");
  }

  return numberFormatter.format(value);
}

export function absoluteUrl(path = "/"): string {
  const base = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  return new URL(path, base).toString();
}
