"use client";

import { ChevronRight, Loader2, ReceiptText, RefreshCw, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatIDR } from "@/lib/format";
import {
  applyOrderStatuses,
  loadOrderHistory,
  parseOrderHistoryRaw,
  readOrderHistoryRaw,
  removeOrderHistory,
  subscribeToOrderHistory,
  type OrderSnapshot,
} from "@/lib/orders/history";
import { buyerStatusLabel, buyerStatusTone } from "@/lib/orders/status";

const REFRESH_INTERVAL_MS = 60_000;

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
}

export function OrderHistoryView() {
  // null saat render server / sebelum hydration.
  const raw = useSyncExternalStore(subscribeToOrderHistory, readOrderHistoryRaw, () => null);
  const entries = useMemo(() => (raw === null ? null : parseOrderHistoryRaw(raw)), [raw]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inflight = useRef(false);

  const refresh = useCallback(async () => {
    const tokens = loadOrderHistory().map((entry) => entry.checkoutToken);

    if (tokens.length === 0 || inflight.current) {
      return;
    }

    inflight.current = true;
    setRefreshing(true);

    try {
      const response = await fetch("/api/orders/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tokens }),
        cache: "no-store",
      });
      const body = (await response.json().catch(() => null)) as {
        orders?: Record<string, OrderSnapshot[]>;
        error?: { message?: string };
      } | null;

      if (!response.ok || !body?.orders) {
        setError(
          body?.error?.message ?? "Status belum bisa diperbarui. Menampilkan data terakhir.",
        );
        return;
      }

      setError(null);
      applyOrderStatuses(body.orders);
    } catch {
      setError("Tidak dapat menghubungi server. Menampilkan data terakhir.");
    } finally {
      inflight.current = false;
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // Ambil status terbaru begitu halaman dibuka (setelah render pertama).
    const initial = window.setTimeout(() => void refresh(), 0);

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    };
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    }, REFRESH_INTERVAL_MS);

    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  if (entries === null) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-xl" />
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 px-6 py-16 text-center">
          <ReceiptText className="size-8 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="text-lg font-medium">Belum ada pesanan</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Pesanan yang kamu buat di perangkat ini akan muncul di sini.
            </p>
          </div>
          <Button asChild variant="outline" className="gap-2">
            <Link href="/produk">
              <ShoppingBag className="size-4" aria-hidden="true" />
              Mulai belanja
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{entries.length} checkout</p>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5"
          onClick={() => void refresh()}
          disabled={refreshing}
        >
          {refreshing ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="size-4" aria-hidden="true" />
          )}
          Perbarui status
        </Button>
      </div>

      {error ? (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">
          {error}
        </p>
      ) : null}

      {entries.map((entry) => {
        const grandTotal = entry.orders.reduce((total, order) => total + order.total, 0);

        return (
          <Card key={entry.checkoutToken}>
            <CardContent className="space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium">{formatDate(entry.createdAt)}</p>
                  <p className="text-xs text-muted-foreground">
                    {entry.orders.length > 1
                      ? `${entry.orders.length} toko`
                      : (entry.orders[0]?.storeName ?? "Pesanan")}
                  </p>
                </div>
                <p className="text-sm font-semibold">{formatIDR(grandTotal)}</p>
              </div>

              <ul className="divide-y rounded-lg border">
                {entry.orders.map((order) => (
                  <li key={order.orderNumber} className="space-y-1 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{order.storeName}</p>
                        <p className="text-xs text-muted-foreground">#{order.orderNumber}</p>
                      </div>
                      <Badge className={buyerStatusTone(order.status)}>
                        {buyerStatusLabel(order.status)}
                      </Badge>
                    </div>
                    <p className="line-clamp-1 text-xs text-muted-foreground">
                      {order.itemNames.join(", ")}
                      {order.itemCount > 0 ? ` · ${order.itemCount} barang` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatIDR(order.total)}
                      {order.shippingPending ? " · ongkir dikonfirmasi penjual" : ""}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-muted-foreground"
                  onClick={() => {
                    if (window.confirm("Hapus pesanan ini dari riwayat di perangkat ini?")) {
                      removeOrderHistory(entry.checkoutToken);
                    }
                  }}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Hapus dari riwayat
                </Button>
                <Button asChild size="sm" className="gap-1">
                  <Link href={`/checkout/sukses/${entry.checkoutToken}`}>
                    Lihat invoice
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
