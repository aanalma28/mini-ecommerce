"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export function RefreshSession({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) {
      return;
    }

    started.current = true;

    async function refresh() {
      try {
        const response = await fetch("/api/auth/refresh", { method: "POST" });

        if (response.ok) {
          router.replace(nextPath);
          router.refresh();
          return;
        }
      } catch {
        // Jatuh ke halaman login.
      }

      router.replace("/admin/login");
      router.refresh();
    }

    void refresh();
  }, [nextPath, router]);

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 text-sm text-muted-foreground">
      Memulihkan sesi…
    </div>
  );
}
