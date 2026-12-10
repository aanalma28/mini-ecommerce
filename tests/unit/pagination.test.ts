import { describe, expect, it } from "vitest";

import { resolvePagination } from "@/lib/pagination";

describe("resolvePagination", () => {
  it("memakai default 12 item", () => {
    expect(resolvePagination()).toEqual({
      page: 1,
      perPage: 12,
      from: 0,
      to: 11,
    });
  });

  it("menghitung offset halaman", () => {
    expect(resolvePagination({ page: 3, perPage: 5 })).toEqual({
      page: 3,
      perPage: 5,
      from: 10,
      to: 14,
    });
  });

  it("membatasi nilai ekstrem", () => {
    expect(resolvePagination({ page: 0, perPage: 0 }).page).toBe(1);
    expect(resolvePagination({ page: 0, perPage: 0 }).perPage).toBe(1);
    expect(resolvePagination({ perPage: 9999 }).perPage).toBe(100);
  });

  it("mengabaikan nilai non-finite", () => {
    const pagination = resolvePagination({
      page: Number.NaN,
      perPage: Number.POSITIVE_INFINITY,
    });

    expect(pagination.page).toBe(1);
    expect(pagination.perPage).toBe(12);
  });
});
