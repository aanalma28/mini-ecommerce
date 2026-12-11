import { ArrowLeft, Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { RegisterSellerForm } from "@/components/auth/register-seller-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Daftar Penjual",
  description: "Daftarkan toko Anda dan mulai berjualan di Mini E-Commerce.",
  robots: { index: false, follow: false },
};

export default function RegisterSellerPage() {
  return (
    <div className="min-h-dvh bg-gradient-to-b from-muted/60 via-background to-background px-4 py-10 sm:py-14">
      <div className="mx-auto w-full max-w-2xl">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Store className="size-5" aria-hidden="true" />
            </span>
            <span className="font-semibold tracking-tight">Mini E-Commerce</span>
          </Link>
          <Button asChild variant="ghost" size="sm" className="gap-2">
            <Link href="/">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Beranda
            </Link>
          </Button>
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Buka toko Anda</CardTitle>
            <CardDescription>
              Isi data toko dan lokasi asal pengiriman. Pendaftaran akan ditinjau superadmin sebelum
              toko aktif.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RegisterSellerForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
