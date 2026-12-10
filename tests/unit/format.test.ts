import { describe, expect, it, vi, afterEach } from "vitest";

import { absoluteUrl, formatIDR, formatNumber } from "@/lib/format";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("formatIDR", () => {
  it("memformat rupiah tanpa desimal", () => {
    const value = formatIDR(60_000).replace(/\u00a0/g, " ");

    expect(value).toBe("Rp 60.000");
  });

  it("memformat nol dan angka besar", () => {
    expect(formatIDR(0).replace(/\u00a0/g, " ")).toBe("Rp 0");
    expect(formatIDR(1_250_000).replace(/\u00a0/g, " ")).toBe("Rp 1.250.000");
  });

  it("menolak nilai non-finite", () => {
    expect(() => formatIDR(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => formatIDR(Number.NaN)).toThrow(RangeError);
  });
});

describe("formatNumber", () => {
  it("memakai pemisah ribuan Indonesia", () => {
    expect(formatNumber(1_250_000)).toBe("1.250.000");
  });
});

describe("absoluteUrl", () => {
  it("menggabungkan path dengan base URL", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://tokoku.example");

    expect(absoluteUrl("/cart")).toBe("https://tokoku.example/cart");
  });

  it("memakai default localhost saat env tidak diisi", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");

    expect(absoluteUrl("/")).toBe("http://localhost:3000/");
  });
});
