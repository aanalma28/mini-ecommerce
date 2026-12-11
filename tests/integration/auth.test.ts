import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { verifyAccessToken } from "@/lib/auth/jwt";
import { hashPassword } from "@/lib/auth/password";
import {
  assertRegistrationAllowed,
  hashIdentifier,
  recordAuthAttempt,
} from "@/lib/auth/rate-limit";
import {
  changeAdminPassword,
  loginAdmin,
  logoutAdminSession,
  refreshAdminSession,
} from "@/lib/auth/service";
import { getActiveAdminSession } from "@/lib/auth/session";
import { updateAdminPassword } from "@/lib/repositories/admins";
import { getServiceClient } from "./helpers/clients";
import { cleanupRun, createTestSeller, makeRunId, type TestSeller } from "./helpers/fixtures";
import { integrationEnabled } from "./setup";

const describeDb = integrationEnabled ? describe : describe.skip;

type TestSuperadmin = {
  id: string;
  email: string;
};

async function createTestSuperadmin(runId: string): Promise<TestSuperadmin> {
  const supabase = getServiceClient();
  const email = `${runId}-super@itest.local`;
  const passwordHash = await hashPassword("Super123!");

  const { data, error } = await supabase
    .from("admins")
    .insert({
      email,
      password_hash: passwordHash,
      full_name: "ITest Superadmin",
      role: "superadmin",
      is_active: true,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(`Gagal membuat superadmin test: ${error?.message ?? "unknown"}`);
  }

  return { id: data.id, email };
}

describeDb("auth service", () => {
  const runId = makeRunId();
  const rateLimitIp = "198.51.100.77";
  const registerIp = "203.0.113.88";

  let seller: TestSeller;
  let pendingSeller: TestSeller;
  let passwordSeller: TestSeller;
  let rateLimitSeller: TestSeller;
  let superadmin: TestSuperadmin;

  beforeAll(async () => {
    seller = await createTestSeller(runId, "auth");
    pendingSeller = await createTestSeller(runId, "pending", false);
    passwordSeller = await createTestSeller(runId, "password");
    rateLimitSeller = await createTestSeller(runId, "rate");
    superadmin = await createTestSuperadmin(runId);

    await updateAdminPassword(seller.adminId, await hashPassword("Seller123!"));
    await updateAdminPassword(pendingSeller.adminId, await hashPassword("Pending123!"));
    await updateAdminPassword(passwordSeller.adminId, await hashPassword("Lama1234!"));
    await updateAdminPassword(rateLimitSeller.adminId, await hashPassword("Rate1234!"));
  });

  afterAll(async () => {
    const supabase = getServiceClient();
    const identifiers = [
      seller.email,
      pendingSeller.email,
      passwordSeller.email,
      rateLimitSeller.email,
      superadmin.email,
    ].map(hashIdentifier);

    await supabase.from("auth_attempts").delete().in("identifier_hash", identifiers);
    await supabase.from("auth_attempts").delete().eq("ip", rateLimitIp);
    await supabase.from("auth_attempts").delete().eq("ip", registerIp);
    await cleanupRun(runId);
  });

  it("login seller menghasilkan token dengan store_id", async () => {
    const result = await loginAdmin({
      email: seller.email,
      password: "Seller123!",
      ip: null,
      userAgent: "vitest",
    });

    expect(result.admin.role).toBe("seller");
    expect(result.store?.id).toBe(seller.storeId);

    const claims = await verifyAccessToken(result.accessToken);
    expect(claims).toMatchObject({
      sub: seller.adminId,
      role: "seller",
      storeId: seller.storeId,
    });
  });

  it("login superadmin tidak memiliki store_id", async () => {
    const result = await loginAdmin({
      email: superadmin.email,
      password: "Super123!",
      ip: null,
    });
    const claims = await verifyAccessToken(result.accessToken);

    expect(result.admin.role).toBe("superadmin");
    expect(result.store).toBeNull();
    expect(claims?.storeId).toBeNull();
  });

  it("seller pending tidak bisa login", async () => {
    await expect(
      loginAdmin({
        email: pendingSeller.email,
        password: "Pending123!",
        ip: null,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("refresh merotasi token dan logout mencabut sesi", async () => {
    const first = await loginAdmin({
      email: seller.email,
      password: "Seller123!",
      ip: null,
    });

    const refreshed = await refreshAdminSession(first.refreshToken);
    expect(refreshed.refreshToken).not.toBe(first.refreshToken);

    await expect(refreshAdminSession(first.refreshToken)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });

    await logoutAdminSession(refreshed.refreshToken);
    await expect(refreshAdminSession(refreshed.refreshToken)).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("ubah password mencabut sesi lain dan mengganti kredensial", async () => {
    const first = await loginAdmin({
      email: passwordSeller.email,
      password: "Lama1234!",
      ip: null,
    });
    const second = await loginAdmin({
      email: passwordSeller.email,
      password: "Lama1234!",
      ip: null,
    });
    const firstClaims = await verifyAccessToken(first.accessToken);
    const secondClaims = await verifyAccessToken(second.accessToken);

    expect(firstClaims?.sid).toBeTruthy();
    expect(secondClaims?.sid).toBeTruthy();

    await changeAdminPassword({
      adminId: passwordSeller.adminId,
      sessionId: firstClaims!.sid,
      currentPassword: "Lama1234!",
      newPassword: "Baru1234!",
    });

    expect(await getActiveAdminSession(secondClaims!.sid)).toBeNull();

    await expect(
      loginAdmin({
        email: passwordSeller.email,
        password: "Lama1234!",
        ip: null,
      }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });

    const relogin = await loginAdmin({
      email: passwordSeller.email,
      password: "Baru1234!",
      ip: null,
    });
    expect(relogin.admin.id).toBe(passwordSeller.adminId);
  });

  it("rate limit login memblokir setelah 5 kegagalan", async () => {
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await expect(
        loginAdmin({
          email: rateLimitSeller.email,
          password: "password-salah",
          ip: rateLimitIp,
        }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    }

    await expect(
      loginAdmin({
        email: rateLimitSeller.email,
        password: "Rate1234!",
        ip: rateLimitIp,
      }),
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });

  it("rate limit registrasi membatasi percobaan per IP", async () => {
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await recordAuthAttempt({
        action: "register",
        identifier: `${runId}-reg-${attempt}@itest.local`,
        ip: registerIp,
        success: true,
      });
    }

    await expect(assertRegistrationAllowed(registerIp)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
  });
});
