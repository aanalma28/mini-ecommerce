"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const REFRESH_INTERVAL_MS = 10 * 60 * 1000;

export function SessionRefresher() {
  const router = useRouter();

  useEffect(() => {
    const interval = window.setInterval(async () => {
      try {
        const response = await fetch("/api/auth/refresh", { method: "POST" });

        if (!response.ok) {
          router.replace("/admin/login");
          router.refresh();
        }
      } catch {
        // Biarkan sesi berjalan; request berikutnya akan menangani 401.
      }
    }, REFRESH_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [router]);

  return null;
}
