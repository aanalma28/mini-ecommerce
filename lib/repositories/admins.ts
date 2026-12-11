import { mapSupabaseError } from "@/lib/errors";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import type { Admin } from "@/types/domain";

export async function getAdminByEmail(email: string): Promise<Admin | null> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("admins")
    .select("*")
    .eq("email", email)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  return data;
}

export async function getAdminById(adminId: string): Promise<Admin | null> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase.from("admins").select("*").eq("id", adminId).maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  return data;
}

export async function touchLastLogin(adminId: string): Promise<void> {
  const supabase = createSupabaseServiceClient();
  const { error } = await supabase
    .from("admins")
    .update({ last_login_at: new Date().toISOString() })
    .eq("id", adminId);

  if (error) {
    throw mapSupabaseError(error);
  }
}

export async function updateAdminPassword(adminId: string, passwordHash: string): Promise<void> {
  const supabase = createSupabaseServiceClient();
  const { error } = await supabase
    .from("admins")
    .update({ password_hash: passwordHash })
    .eq("id", adminId);

  if (error) {
    throw mapSupabaseError(error, "Gagal memperbarui password.");
  }
}

export async function getSuperadminId(): Promise<string | null> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("admins")
    .select("id")
    .eq("role", "superadmin")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  return data?.id ?? null;
}
