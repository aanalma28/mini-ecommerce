"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

type StoreStatus = "pending" | "active" | "suspended";

export function StoreStatusActions({
  storeId,
  status,
  canActivate = true,
}: {
  storeId: string;
  status: StoreStatus;
  canActivate?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function update(nextStatus: StoreStatus, rejectionReason?: string) {
    setError(null);
    setLoading(nextStatus);

    try {
      const response = await fetch(`/api/superadmin/stores/${storeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, rejectionReason }),
      });
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        setError(body?.error?.message ?? "Gagal mengubah status toko.");
        return;
      }

      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {status === "pending" ? (
          <>
            <Button
              type="button"
              size="sm"
              disabled={!canActivate || loading !== null}
              onClick={() => update("active")}
            >
              {loading === "active" ? "Menyetujui…" : "Setujui"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading !== null}
              onClick={() => update("suspended", "Ditolak oleh superadmin.")}
            >
              {loading === "suspended" ? "Menolak…" : "Tolak"}
            </Button>
          </>
        ) : null}

        {status === "active" ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={loading !== null}
            onClick={() => update("suspended", "Dinonaktifkan oleh superadmin.")}
          >
            {loading === "suspended" ? "Menonaktifkan…" : "Suspend"}
          </Button>
        ) : null}

        {status === "suspended" ? (
          <Button
            type="button"
            size="sm"
            disabled={!canActivate || loading !== null}
            onClick={() => update("active")}
          >
            {loading === "active" ? "Mengaktifkan…" : "Aktifkan"}
          </Button>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
