// @vitest-environment node

import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "@/proxy";
import { signAccessToken } from "@/lib/auth/jwt";

const SELLER_CLAIMS = {
  sub: "11111111-1111-4111-8111-111111111111",
  role: "seller" as const,
  storeId: "22222222-2222-4222-8222-222222222222",
  sid: "33333333-3333-4333-8333-333333333333",
};

const SUPERADMIN_CLAIMS = {
  sub: "44444444-4444-4444-8444-444444444444",
  role: "superadmin" as const,
  storeId: null,
  sid: "55555555-5555-4555-8555-555555555555",
};

function request(path: string, cookie?: string) {
  return new NextRequest(`http://localhost:3000${path}`, {
    headers: cookie ? { cookie } : undefined,
  });
}

function location(response: Response): URL | null {
  const header = response.headers.get("location");

  return header ? new URL(header) : null;
}

describe("proxy admin", () => {
  it("mengarahkan pengunjung tanpa sesi ke login", async () => {
    const response = await proxy(request("/admin/dashboard"));
    const url = location(response);

    expect(url?.pathname).toBe("/admin/login");
    expect(url?.searchParams.get("next")).toBe("/admin/dashboard");
  });

  it("mengarahkan ke refresh jika refresh token ada", async () => {
    const response = await proxy(request("/admin/dashboard", "me_refresh=abc"));
    const url = location(response);

    expect(url?.pathname).toBe("/admin/refresh");
    expect(url?.searchParams.get("next")).toBe("/admin/dashboard");
  });

  it("seller dapat membuka dashboard dan ditolak di area superadmin", async () => {
    const token = await signAccessToken(SELLER_CLAIMS);

    const dashboard = await proxy(request("/admin/dashboard", `me_access=${token}`));
    expect(location(dashboard)).toBeNull();

    const superadmin = await proxy(request("/admin/superadmin", `me_access=${token}`));
    expect(location(superadmin)?.pathname).toBe("/admin/dashboard");
  });

  it("superadmin diarahkan dari dashboard seller", async () => {
    const token = await signAccessToken(SUPERADMIN_CLAIMS);

    const response = await proxy(request("/admin/dashboard", `me_access=${token}`));

    expect(location(response)?.pathname).toBe("/admin/superadmin");
  });

  it("login dengan sesi valid diarahkan ke dashboard sesuai peran", async () => {
    const token = await signAccessToken(SELLER_CLAIMS);

    const response = await proxy(request("/admin/login", `me_access=${token}`));

    expect(location(response)?.pathname).toBe("/admin/dashboard");
  });
});
