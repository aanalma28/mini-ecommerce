import { Store } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Masuk Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-muted/60 via-background to-background px-4 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="flex items-center justify-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Store className="size-5" aria-hidden="true" />
          </span>
          <span className="font-semibold tracking-tight">Mini E-Commerce</span>
        </Link>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Masuk dashboard</CardTitle>
            <CardDescription>
              Gunakan akun penjual atau superadmin yang sudah terdaftar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Dengan masuk, Anda menyetujui penggunaan data untuk operasional toko.
        </p>
      </div>
    </div>
  );
}
