"server-only";

import { AppError, mapSupabaseError } from "@/lib/errors";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

import type { Admin, AdminRole, Store } from "@/types/domain";

import { readAuthCookies } from "./cookies";
import { verifyAccessToken } from "./jwt";
import { getActiveAdminSession } from "./session";

export type AuthContext = {
  admin: Admin;
  store: Store | null;
  sessionId: string;
  role: AdminRole;
};

export type SellerContext = AuthContext & {
  role: "seller";
  store: Store;
};

export type SuperadminContext = AuthContext & {
  role: "superadmin";
  store: null;
};

export async function getAuthContext(): Promise<AuthContext | null> {
  const { accessToken } = await readAuthCookies();

  if (!accessToken) {
    return null;
  }

  const claims = await verifyAccessToken(accessToken);

  if (!claims) {
    return null;
  }

  const session = await getActiveAdminSession(claims.sid);

  if (!session || session.admin_id !== claims.sub) {
    return null;
  }

  const supabase = createSupabaseServiceClient();
  const { data: admin, error } = await supabase
    .from("admins")
    .select("*")
    .eq("id", claims.sub)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  if (!admin || !admin.is_active || admin.role !== claims.role) {
    return null;
  }

  if (admin.role === "seller") {
    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("*")
      .eq("owner_id", admin.id)
      .maybeSingle();

    if (storeError) {
      throw mapSupabaseError(storeError);
    }

    if (!store || store.status !== "active" || store.id !== claims.storeId) {
      return null;
    }

    return {
      admin,
      store,
      sessionId: session.id,
      role: "seller",
    };
  }

  return {
    admin,
    store: null,
    sessionId: session.id,
    role: "superadmin",
  };
}

export async function requireAuth(): Promise<AuthContext> {
  const context = await getAuthContext();

  if (!context) {
    throw new AppError("UNAUTHORIZED", "Silakan login kembali.");
  }

  return context;
}

export async function requireSeller(): Promise<SellerContext> {
  const context = await requireAuth();

  if (context.role !== "seller" || !context.store) {
    throw new AppError("FORBIDDEN", "Halaman ini hanya untuk penjual.");
  }

  return context as SellerContext;
}

export async function requireSuperadmin(): Promise<SuperadminContext> {
  const context = await requireAuth();

  if (context.role !== "superadmin") {
    throw new AppError("FORBIDDEN", "Halaman ini hanya untuk superadmin.");
  }

  return context as SuperadminContext;
}
