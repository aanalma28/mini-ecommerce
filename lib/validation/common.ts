import { z } from "zod";

/**
 * Normalisasi nomor Indonesia ke format 62xxxxxxxx.
 * Menerima 08xx, +62xxx, 62xxx, spasi, tanda hubung, dan tanda kurung.
 */
export function normalizePhoneSafe(value: string): string | null {
  const digits = value.replace(/[^\d]/g, "").replace(/^0+/, "0");
  const withoutLeadingZero = digits.startsWith("0") ? digits.slice(1) : digits;

  let normalized: string;

  if (digits.startsWith("0")) {
    normalized = `62${digits.slice(1)}`;
  } else if (digits.startsWith("62")) {
    normalized = digits;
  } else if (digits.startsWith("8")) {
    normalized = `62${digits}`;
  } else {
    return null;
  }

  // Cegah input aneh seperti 0000 atau nomor terlalu pendek/panjang.
  if (withoutLeadingZero.length < 8) {
    return null;
  }

  return /^62\d{8,15}$/.test(normalized) ? normalized : null;
}

export function normalizePhone(value: string): string {
  const normalized = normalizePhoneSafe(value);

  if (!normalized) {
    throw new Error("Nomor HP tidak valid.");
  }

  return normalized;
}

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Nomor HP wajib diisi")
  .transform((value) => normalizePhoneSafe(value))
  .refine((value): value is string => value !== null, {
    message: "Nomor HP tidak valid. Gunakan format 08xx atau 62xx.",
  });

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), {
    message: "Email tidak valid",
  });

export const passwordSchema = z
  .string()
  .min(8, "Password minimal 8 karakter")
  .max(72, "Password maksimal 72 karakter");

export const postalCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{5}$/, "Kode pos harus 5 digit");

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Slug wajib diisi")
  .max(80, "Slug maksimal 80 karakter")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung");

export const uuidSchema = z.uuid("ID tidak valid");

export const searchTermSchema = z.string().trim().max(100).optional();

/** Membersihkan karakter khusus yang mengganggu sintaks filter PostgREST. */
export function sanitizeSearchTerm(value: string): string {
  return value
    .replace(/[%_,()\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const paginationFields = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(12),
};
