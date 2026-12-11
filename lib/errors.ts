import { ZodError } from "zod";

export type AppErrorCode =
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "INTERNAL";

const STATUS_BY_CODE: Record<AppErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INTERNAL: 500,
};

export class AppError extends Error {
  readonly status: number;

  constructor(
    readonly code: AppErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
    this.status = STATUS_BY_CODE[code];
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

type SupabaseErrorLike = {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
};

/**
 * Menerjemahkan error PostgREST/PostgreSQL menjadi AppError yang aman
 * ditampilkan ke client. Pesan mentah database tidak pernah diteruskan.
 */
export function mapSupabaseError(
  error: SupabaseErrorLike,
  fallbackMessage = "Terjadi kesalahan pada database.",
): AppError {
  switch (error.code) {
    case "23505":
      return new AppError("CONFLICT", "Data sudah ada. Periksa kembali nilai unik.");
    case "23503":
      return new AppError("CONFLICT", "Data masih terhubung dengan data lain.");
    case "23514":
      return new AppError("VALIDATION_ERROR", "Data tidak memenuhi aturan validasi.");
    case "42501":
      return new AppError("FORBIDDEN", "Anda tidak memiliki akses ke data ini.");
    case "PGRST116":
      return new AppError("NOT_FOUND", "Data tidak ditemukan.");
    case "PGRST301":
      return new AppError("UNAUTHORIZED", "Sesi tidak valid. Silakan login kembali.");
    default:
      return new AppError("INTERNAL", fallbackMessage, {
        databaseCode: error.code,
      });
  }
}

export function toErrorResponse(error: unknown): {
  status: number;
  body: { error: { code: AppErrorCode; message: string; details?: unknown } };
} {
  if (error instanceof ZodError) {
    return {
      status: 400,
      body: {
        error: {
          code: "VALIDATION_ERROR",
          message: "Data tidak valid.",
          details: error.flatten(),
        },
      },
    };
  }

  const appError =
    error instanceof AppError
      ? error
      : new AppError("INTERNAL", "Terjadi kesalahan yang tidak terduga.");

  return {
    status: appError.status,
    body: {
      error: {
        code: appError.code,
        message: appError.message,
        ...(appError.details === undefined ? {} : { details: appError.details }),
      },
    },
  };
}
