import type { Metadata } from "next";

import { CartView } from "@/components/store/cart-view";

export const metadata: Metadata = {
  title: "Keranjang",
  description: "Keranjang belanja kamu tersimpan otomatis di perangkat ini.",
};

export default function CartPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-sm font-medium text-muted-foreground">Belanja</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Keranjang</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Produk dikelompokkan per toko. Keranjang tersimpan di perangkat ini dan tetap ada setelah
          halaman di-refresh.
        </p>
      </div>

      <div className="mt-8">
        <CartView />
      </div>
    </div>
  );
}
