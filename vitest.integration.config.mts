import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

/**
 * Integration test berjalan di Node dan memakai database utama dengan data uji
 * berprefix + cleanup (lihat docs/SETUP.md). Test nyata ditambahkan pada
 * Segmen 2; tanpa ALLOW_DB_TESTS=1 suite akan skip.
 */
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      "server-only": fileURLToPath(new URL("./tests/mocks/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    globals: false,
    include: ["tests/integration/**/*.test.ts"],
    setupFiles: ["./tests/integration/setup.ts"],
    testTimeout: 60_000,
    hookTimeout: 60_000,
    fileParallelism: false,
    passWithNoTests: true,
  },
});
