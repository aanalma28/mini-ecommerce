import type { Page } from "@playwright/test";

/**
 * Menunggu React selesai hydrate. Pada halaman SSR, properti fiber baru
 * muncul setelah hydration; mencegah klik jatuh ke submit form native.
 */
export async function waitForHydration(page: Page, selector = "form"): Promise<void> {
  await page.waitForFunction(
    (sel) => {
      const element = document.querySelector(sel);

      return Boolean(
        element &&
        Object.keys(element).some(
          (key) => key.startsWith("__reactFiber$") || key.startsWith("__reactProps$"),
        ),
      );
    },
    selector,
    { timeout: 30_000 },
  );
}
