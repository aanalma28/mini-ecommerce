import { describe, expect, it } from "vitest";
import { z } from "zod";

import { AppError, mapSupabaseError, toErrorResponse } from "@/lib/errors";

describe("mapSupabaseError", () => {
  it("memetakan unique violation menjadi CONFLICT", () => {
    const error = mapSupabaseError({ code: "23505" });

    expect(error).toBeInstanceOf(AppError);
    expect(error.code).toBe("CONFLICT");
    expect(error.status).toBe(409);
  });

  it("memetakan permission denied menjadi FORBIDDEN", () => {
    expect(mapSupabaseError({ code: "42501" }).status).toBe(403);
  });

  it("memetakan no rows menjadi NOT_FOUND", () => {
    expect(mapSupabaseError({ code: "PGRST116" }).code).toBe("NOT_FOUND");
  });

  it("menyembunyikan error database yang tidak dikenal", () => {
    const error = mapSupabaseError({ code: "XX000", message: "raw secret" });

    expect(error.code).toBe("INTERNAL");
    expect(error.message).not.toContain("raw secret");
  });
});

describe("toErrorResponse", () => {
  it("mengembalikan status dan body standar", () => {
    const response = toErrorResponse(new AppError("FORBIDDEN", "Tidak boleh"));

    expect(response.status).toBe(403);
    expect(response.body.error).toMatchObject({
      code: "FORBIDDEN",
      message: "Tidak boleh",
    });
  });

  it("mengubah error tak dikenal menjadi INTERNAL", () => {
    const response = toErrorResponse(new Error("boom"));

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe("INTERNAL");
  });

  it("mengubah ZodError menjadi VALIDATION_ERROR 400", () => {
    try {
      z.object({ email: z.string().min(5) }).parse({ email: "x" });
    } catch (error) {
      const response = toErrorResponse(error);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(response.body.error.details).toBeTruthy();
    }
  });
});
