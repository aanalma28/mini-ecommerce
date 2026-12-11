import { describe, expect, it } from "vitest";

import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  it("melaporkan status layanan beserta dependency check", async () => {
    const response = await GET();
    const body = (await response.json()) as {
      status: string;
      service: string;
      version: string;
      timestamp: string;
      checks: { database: string; storage: string };
    };

    expect([200, 503]).toContain(response.status);
    expect(["ok", "degraded"]).toContain(body.status);
    expect(body.service).toBe("mini-ecommerce");
    expect(body.version).toBeTruthy();
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
    expect(["ok", "error", "not_configured"]).toContain(body.checks.database);
    expect(["ok", "error", "not_configured"]).toContain(body.checks.storage);
    expect(response.status === 200).toBe(body.status === "ok");
  });

  it("tidak menyimpan response di cache", async () => {
    const response = await GET();

    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});
