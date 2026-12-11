import type { Metadata } from "next";

import { CheckoutView } from "@/components/checkout/checkout-view";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Selesaikan pesanan dalam tiga langkah.",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-sm font-medium text-muted-foreground">Checkout</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Selesaikan pesanan</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Pesanan akan dipisahkan otomatis per toko, termasuk ongkir dan WhatsApp tujuannya.
        </p>
      </div>

      <div className="mt-6">
        <CheckoutView />
      </div>
    </div>
  );
}
