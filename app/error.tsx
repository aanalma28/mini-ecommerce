"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-16">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertTriangle className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">Terjadi kesalahan</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Kami tidak dapat memuat halaman ini. Coba muat ulang; jika masih terjadi, hubungi pemilik
          toko.
        </p>
        <Button onClick={reset} className="mt-6 gap-2">
          <RotateCcw className="size-4" aria-hidden="true" />
          Coba lagi
        </Button>
      </div>
    </div>
  );
}
