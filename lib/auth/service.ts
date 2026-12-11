"server-only";

import { AppError } from "@/lib/errors";
import {
  getAdminById,
  getAdminByEmail,
  touchLastLogin,
  updateAdminPassword,
} from "@/lib/repositories/admins";
import { getStoreByOwnerId } from "@/lib/repositories/stores";

import type { Admin, Store } from "@/types/domain";

import { signAccessToken } from "./jwt";
import { hashPassword, verifyDummyPassword, verifyPassword } from "./password";
import { assertLoginAllowed, recordAuthAttempt } from "./rate-limit";
import {
  createAdminSession,
  revokeAdminSessionByToken,
  revokeOtherAdminSessions,
  rotateAdminSession,
} from "./session";

export type AuthResult = {
  admin: Admin;
  store: Store | null;
  accessToken: string;
  refreshToken: string;
};

export type LoginInput = {
  email: string;
  password: string;
  ip: string | null;
  userAgent?: string | null;
};

function assertActiveAccount(admin: Admin, store: Store | null): void {
  if (!admin.is_active) {
    throw new AppError(
      "FORBIDDEN",
      admin.role === "seller"
        ? "Akun penjual belum disetujui superadmin."
        : "Akun ini sedang nonaktif.",
    );
  }

  if (admin.role === "seller") {
    if (!store) {
      throw new AppError("FORBIDDEN", "Toko tidak ditemukan.");
    }

    if (store.status === "pending") {
      throw new AppError("FORBIDDEN", "Toko masih menunggu persetujuan superadmin.");
    }

    if (store.status === "suspended") {
      throw new AppError("FORBIDDEN", "Toko sedang dinonaktifkan.");
    }
  }
}

export async function loginAdmin(input: LoginInput): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  await assertLoginAllowed(email, input.ip);

  const admin = await getAdminByEmail(email);

  if (!admin) {
    await verifyDummyPassword(input.password);
    await recordAuthAttempt({
      action: "login",
      identifier: email,
      ip: input.ip,
      success: false,
    });
    throw new AppError("UNAUTHORIZED", "Email atau password salah.");
  }

  const validPassword = await verifyPassword(input.password, admin.password_hash);

  if (!validPassword) {
    await recordAuthAttempt({
      action: "login",
      identifier: email,
      ip: input.ip,
      success: false,
    });
    throw new AppError("UNAUTHORIZED", "Email atau password salah.");
  }

  const store = admin.role === "seller" ? await getStoreByOwnerId(admin.id) : null;
  assertActiveAccount(admin, store);

  const session = await createAdminSession(admin.id, {
    ip: input.ip,
    userAgent: input.userAgent,
  });

  const accessToken = await signAccessToken({
    sub: admin.id,
    role: admin.role,
    storeId: store?.id ?? null,
    sid: session.sessionId,
  });

  await recordAuthAttempt({
    action: "login",
    identifier: email,
    ip: input.ip,
    success: true,
  });

  try {
    await touchLastLogin(admin.id);
  } catch (error) {
    console.error("Gagal memperbarui last_login_at:", error);
  }

  return {
    admin,
    store,
    accessToken,
    refreshToken: session.refreshToken,
  };
}

export async function refreshAdminSession(rawRefreshToken: string): Promise<AuthResult> {
  const rotated = await rotateAdminSession(rawRefreshToken);
  const admin = await getAdminById(rotated.adminId);

  if (!admin) {
    await revokeAdminSessionByToken(rotated.refreshToken);
    throw new AppError("UNAUTHORIZED", "Sesi tidak valid.");
  }

  const store = admin.role === "seller" ? await getStoreByOwnerId(admin.id) : null;

  try {
    assertActiveAccount(admin, store);
  } catch (error) {
    await revokeAdminSessionByToken(rotated.refreshToken);
    throw error;
  }

  const accessToken = await signAccessToken({
    sub: admin.id,
    role: admin.role,
    storeId: store?.id ?? null,
    sid: rotated.sessionId,
  });

  return {
    admin,
    store,
    accessToken,
    refreshToken: rotated.refreshToken,
  };
}

export async function logoutAdminSession(rawRefreshToken: string | undefined): Promise<void> {
  if (!rawRefreshToken) {
    return;
  }

  await revokeAdminSessionByToken(rawRefreshToken);
}

export async function changeAdminPassword(input: {
  adminId: string;
  sessionId: string;
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  const admin = await getAdminById(input.adminId);

  if (!admin) {
    throw new AppError("UNAUTHORIZED", "Sesi tidak valid.");
  }

  const valid = await verifyPassword(input.currentPassword, admin.password_hash);

  if (!valid) {
    throw new AppError("VALIDATION_ERROR", "Password lama salah.");
  }

  const passwordHash = await hashPassword(input.newPassword);
  await updateAdminPassword(admin.id, passwordHash);
  await revokeOtherAdminSessions(admin.id, input.sessionId);
}
