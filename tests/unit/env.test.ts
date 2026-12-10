import { describe, expect, it } from "vitest";

import { parseServerEnv } from "@/lib/env";

describe("parseServerEnv", () => {
  it("memberi nilai default saat env kosong", () => {
    const env = parseServerEnv({});

    expect(env.NODE_ENV).toBe("development");
    expect(env.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBeUndefined();
  });

  it("menerima konfigurasi Supabase dan JWT", () => {
    const env = parseServerEnv({
      NODE_ENV: "test",
      NEXT_PUBLIC_APP_URL: "https://tokoku.example",
      NEXT_PUBLIC_SUPABASE_URL: "https://project.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
      ADMIN_JWT_SECRET: "x".repeat(32),
    });

    expect(env.NODE_ENV).toBe("test");
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("https://project.supabase.co");
    expect(env.ADMIN_JWT_SECRET).toHaveLength(32);
  });

  it("menganggap string kosong sebagai undefined", () => {
    const env = parseServerEnv({
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "   ",
    });

    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBeUndefined();
    expect(env.NEXT_PUBLIC_SUPABASE_ANON_KEY).toBeUndefined();
  });

  it("menolak URL dan NODE_ENV yang tidak valid", () => {
    expect(() => parseServerEnv({ NEXT_PUBLIC_APP_URL: "bukan-url" })).toThrowError();
    expect(() => parseServerEnv({ NODE_ENV: "staging" })).toThrowError();
  });

  it("menolak connection string PostgreSQL di variabel NEXT_PUBLIC", () => {
    expect(() =>
      parseServerEnv({
        NEXT_PUBLIC_SUPABASE_URL:
          "postgresql://postgres:secret@db.example.supabase.co:5432/postgres",
      }),
    ).toThrowError();
  });

  it("menerima connection string PostgreSQL di SUPABASE_DB_URL", () => {
    const env = parseServerEnv({
      SUPABASE_DB_URL: "postgresql://postgres:secret@db.example.supabase.co:5432/postgres",
    });

    expect(env.SUPABASE_DB_URL).toContain("postgresql://");
  });
});
