"server-only";

import { createHash } from "node:crypto";
import { isIP } from "node:net";

import type { NextRequest } from "next/server";

import { AppError, mapSupabaseError } from "@/lib/errors";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

import {
  LOGIN_MAX_ATTEMPTS,
  LOGIN_WINDOW_MINUTES,
  REGISTER_MAX_ATTEMPTS,
  REGISTER_WINDOW_MINUTES,
} from "./constants";

export type AuthAction = "login" | "register" | "refresh" | "password";

export function hashIdentifier(value: string): string {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}

export function normalizeIp(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  return isIP(value) ? value : null;
}

export function getRequestIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  const candidate =
    forwarded?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip")?.trim() ?? null;

  return normalizeIp(candidate);
}

function windowStart(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

export async function recordAuthAttempt(input: {
  action: AuthAction;
  identifier: string;
  ip?: string | null;
  success: boolean;
}): Promise<void> {
  const supabase = createSupabaseServiceClient();

  try {
    const { error } = await supabase.from("auth_attempts").insert({
      action: input.action,
      identifier_hash: hashIdentifier(input.identifier),
      ip: normalizeIp(input.ip),
      success: input.success,
    });

    if (error) {
      console.error("Gagal mencatat auth attempt:", error.message);
    }
  } catch (error) {
    console.error("Gagal mencatat auth attempt:", error);
  }
}

async function countAttempts(input: {
  action: AuthAction;
  identifierHash?: string;
  ip?: string | null;
  success?: boolean;
  since: string;
}): Promise<number> {
  const supabase = createSupabaseServiceClient();
  let query = supabase
    .from("auth_attempts")
    .select("id", { count: "exact", head: true })
    .eq("action", input.action)
    .gte("created_at", input.since);

  if (input.identifierHash) {
    query = query.eq("identifier_hash", input.identifierHash);
  }

  if (input.ip) {
    query = query.eq("ip", input.ip);
  }

  if (input.success !== undefined) {
    query = query.eq("success", input.success);
  }

  const { count, error } = await query;

  if (error) {
    throw mapSupabaseError(error);
  }

  return count ?? 0;
}

export async function assertLoginAllowed(email: string, ip: string | null): Promise<void> {
  const since = windowStart(LOGIN_WINDOW_MINUTES);
  const identifierHash = hashIdentifier(email);

  const byIdentifier = await countAttempts({
    action: "login",
    identifierHash,
    success: false,
    since,
  });

  const byIp = ip ? await countAttempts({ action: "login", ip, success: false, since }) : 0;

  if (byIdentifier >= LOGIN_MAX_ATTEMPTS || byIp >= LOGIN_MAX_ATTEMPTS) {
    throw new AppError("RATE_LIMITED", "Terlalu banyak percobaan login. Coba lagi dalam 15 menit.");
  }
}

export async function assertRegistrationAllowed(ip: string | null): Promise<void> {
  if (!ip) {
    return;
  }

  const attempts = await countAttempts({
    action: "register",
    ip,
    since: windowStart(REGISTER_WINDOW_MINUTES),
  });

  if (attempts >= REGISTER_MAX_ATTEMPTS) {
    throw new AppError(
      "RATE_LIMITED",
      "Terlalu banyak pendaftaran dari jaringan ini. Coba lagi nanti.",
    );
  }
}
