// @vitest-environment node

import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { signAccessToken, verifyAccessToken } from "@/lib/auth/jwt";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { assertSameOrigin } from "@/lib/auth/csrf";

const TOKEN_CLAIMS = {
  sub: "11111111-1111-4111-8111-111111111111",
  role: "seller" as const,
  storeId: "22222222-2222-4222-8222-222222222222",
  sid: "33333333-3333-4333-8333-333333333333",
};

describe("JWT akses admin", () => {
  it("menandatangani dan memverifikasi klaim", async () => {
    const token = await signAccessToken(TOKEN_CLAIMS);
    const claims = await verifyAccessToken(token);

    expect(claims).toMatchObject(TOKEN_CLAIMS);
    expect(claims?.type).toBe("access");
  });

  it("menolak token yang diubah", async () => {
    const token = await signAccessToken(TOKEN_CLAIMS);
    const tampered = `${token.slice(0, -1)}x`;

    expect(await verifyAccessToken(tampered)).toBeNull();
  });
});

describe("password", () => {
  it("membuat hash bcrypt dan memverifikasi password", { timeout: 20_000 }, async () => {
    const passwordHash = await hashPassword("Rahasia123!");

    expect(passwordHash).not.toBe("Rahasia123!");
    expect(passwordHash.startsWith("$2")).toBe(true);
    expect(await verifyPassword("Rahasia123!", passwordHash)).toBe(true);
    expect(await verifyPassword("salah", passwordHash)).toBe(false);
  });
});

describe("CSRF origin", () => {
  it("menerima origin yang sama", () => {
    const request = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
    });

    expect(() => assertSameOrigin(request)).not.toThrow();
  });

  it("menolak origin lain dan origin kosong", () => {
    const foreign = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    const missing = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
    });

    expect(() => assertSameOrigin(foreign)).toThrow();
    expect(() => assertSameOrigin(missing)).toThrow();
  });
});
