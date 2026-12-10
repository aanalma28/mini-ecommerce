import { ArrowLeft, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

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
          Produk yang kamu tambahkan akan tersimpan di perangkat ini, meskipun halaman di-refresh
          atau ditutup.
        </p>
      </div>

      <Card className="mt-8">
        <CardContent className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-muted">
            <ShoppingBag className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-lg font-medium">Keranjang masih kosong</p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Tambahkan produk dari katalog untuk mulai belanja. Fitur keranjang lengkap tersedia
              setelah katalog produk aktif.
            </p>
          </div>
          <Button asChild variant="outline" className="gap-2">
            <Link href="/#katalog">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Kembali ke katalog
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
