import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Dipakai unit test JWT/proxy; integration test memakai .env.local.
process.env.ADMIN_JWT_SECRET ??= "test-admin-jwt-secret-".padEnd(48, "x");

afterEach(() => {
  cleanup();
});

// jsdom belum menyediakan matchMedia. Stub ini dipakai komponen responsif.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}
