import { describe, expect, it } from "vitest";

import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  it("mengembalikan status layanan", async () => {
    const response = GET();

    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      status: string;
      service: string;
      version: string;
      timestamp: string;
    };

    expect(body.status).toBe("ok");
    expect(body.service).toBe("mini-ecommerce");
    expect(body.version).toBeTruthy();
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
  });

  it("tidak menyimpan response di cache", () => {
    const response = GET();

    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
