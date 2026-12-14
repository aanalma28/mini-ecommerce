import type { Metadata } from "next";

import { OrderHistoryView } from "@/components/orders/order-history-view";

export const metadata: Metadata = {
  title: "Riwayat Pesanan",
  description: "Riwayat pesanan dan status invoice yang tersimpan di perangkat ini.",
  robots: { index: false, follow: false },
};

export default function OrderHistoryPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="max-w-2xl">
        <p className="text-sm font-medium text-muted-foreground">Belanja</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Riwayat pesanan</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Pesanan tersimpan di perangkat ini tanpa perlu login. Status diperbarui otomatis dari
          penjual.
        </p>
      </div>

      <div className="mt-8">
        <OrderHistoryView />
      </div>
    </div>
  );
}
