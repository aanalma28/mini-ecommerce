"server-only";

import { createHash, randomBytes } from "node:crypto";

import { AppError, mapSupabaseError } from "@/lib/errors";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

import { REFRESH_TOKEN_TTL_SECONDS } from "./constants";

export type SessionMeta = {
  userAgent?: string | null;
  ip?: string | null;
};

export type CreatedSession = {
  sessionId: string;
  refreshToken: string;
  expiresAt: string;
};

export type RotatedSession = {
  sessionId: string;
  adminId: string;
  refreshToken: string;
  expiresAt: string;
};

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function newRefreshToken(): string {
  return randomBytes(32).toString("base64url");
}

function refreshExpiry(): string {
  return new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000).toISOString();
}

export async function createAdminSession(
  adminId: string,
  meta: SessionMeta = {},
): Promise<CreatedSession> {
  const supabase = createSupabaseServiceClient();
  const refreshToken = newRefreshToken();
  const expiresAt = refreshExpiry();

  const { data, error } = await supabase
    .from("admin_sessions")
    .insert({
      admin_id: adminId,
      token_hash: hashToken(refreshToken),
      user_agent: meta.userAgent ?? null,
      ip: meta.ip ?? null,
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (error) {
    throw mapSupabaseError(error, "Gagal membuat sesi login.");
  }

  return { sessionId: data.id, refreshToken, expiresAt };
}

export async function rotateAdminSession(rawToken: string): Promise<RotatedSession> {
  const supabase = createSupabaseServiceClient();
  const oldHash = hashToken(rawToken);

  const { data: session, error } = await supabase
    .from("admin_sessions")
    .select("id,admin_id,token_hash,expires_at,revoked_at")
    .eq("token_hash", oldHash)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  if (
    !session ||
    session.revoked_at !== null ||
    new Date(session.expires_at).getTime() <= Date.now()
  ) {
    throw new AppError("UNAUTHORIZED", "Sesi sudah berakhir. Silakan login kembali.");
  }

  const refreshToken = newRefreshToken();
  const expiresAt = refreshExpiry();
  const { error: updateError } = await supabase
    .from("admin_sessions")
    .update({
      token_hash: hashToken(refreshToken),
      expires_at: expiresAt,
    })
    .eq("id", session.id)
    .eq("token_hash", oldHash);

  if (updateError) {
    throw new AppError("UNAUTHORIZED", "Sesi tidak dapat diperbarui.");
  }

  return {
    sessionId: session.id,
    adminId: session.admin_id,
    refreshToken,
    expiresAt,
  };
}

export async function revokeAdminSessionByToken(rawToken: string): Promise<void> {
  const supabase = createSupabaseServiceClient();
  const { error } = await supabase
    .from("admin_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("token_hash", hashToken(rawToken))
    .is("revoked_at", null);

  if (error) {
    throw mapSupabaseError(error);
  }
}

export async function revokeOtherAdminSessions(
  adminId: string,
  currentSessionId: string,
): Promise<void> {
  const supabase = createSupabaseServiceClient();
  const { error } = await supabase
    .from("admin_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("admin_id", adminId)
    .neq("id", currentSessionId)
    .is("revoked_at", null);

  if (error) {
    throw mapSupabaseError(error);
  }
}

export async function getActiveAdminSession(sessionId: string) {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("admin_sessions")
    .select("id,admin_id,expires_at,revoked_at")
    .eq("id", sessionId)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  if (!data || data.revoked_at !== null || new Date(data.expires_at).getTime() <= Date.now()) {
    return null;
  }

  return data;
}
