/** Ambil hari tercepat dari estimasi ("2-3 hari" → 2). Tanpa estimasi → Infinity. */
export function etdMinDays(etd: string): number {
  if (etd === "Hari ini") {
    return 0;
  }

  const match = etd.match(/\d+/);
  return match ? Number(match[0]) : Number.POSITIVE_INFINITY;
}
