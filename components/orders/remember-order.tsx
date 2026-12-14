"use client";

import { useEffect } from "react";

import { upsertOrderHistory, type OrderSnapshot } from "@/lib/orders/history";

/**
 * Mencatat checkout ke riwayat localStorage saat halaman invoice dibuka.
 * Berlaku juga bila pembeli membuka link invoice di perangkat lain.
 */
export function RememberOrder({
  checkoutToken,
  createdAt,
  orders,
}: {
  checkoutToken: string;
  createdAt: string;
  orders: OrderSnapshot[];
}) {
  useEffect(() => {
    upsertOrderHistory({ checkoutToken, createdAt, orders });
  }, [checkoutToken, createdAt, orders]);

  return null;
}
