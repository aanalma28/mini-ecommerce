import { SignJWT, jwtVerify } from "jose";

import { ACCESS_TOKEN_TTL } from "./constants";

import type { AdminRole } from "@/types/domain";

export type AccessTokenClaims = {
  sub: string;
  role: AdminRole;
  storeId: string | null;
  sid: string;
  type: "access";
};

function getJwtSecret(): Uint8Array {
  const secret = process.env.ADMIN_JWT_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_JWT_SECRET harus diisi minimal 32 karakter.");
  }

  return new TextEncoder().encode(secret);
}

export async function signAccessToken(claims: Omit<AccessTokenClaims, "type">): Promise<string> {
  return new SignJWT({
    role: claims.role,
    storeId: claims.storeId,
    sid: claims.sid,
    type: "access",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .sign(getJwtSecret());
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });

    if (
      payload.type !== "access" ||
      typeof payload.sub !== "string" ||
      typeof payload.sid !== "string" ||
      (payload.role !== "seller" && payload.role !== "superadmin") ||
      (payload.storeId !== null && typeof payload.storeId !== "string")
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      role: payload.role,
      storeId: (payload.storeId as string | null | undefined) ?? null,
      sid: payload.sid,
      type: "access",
    };
  } catch {
    return null;
  }
}
