import { Home, SearchX } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-16">
      <div className="w-full max-w-md text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted">
          <SearchX className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-5 text-sm font-medium text-muted-foreground">404</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Tautan yang kamu buka mungkin sudah dipindahkan atau tidak pernah ada.
        </p>
        <Button asChild className="mt-6 gap-2">
          <Link href="/">
            <Home className="size-4" aria-hidden="true" />
            Kembali ke beranda
          </Link>
        </Button>
      </div>
    </div>
  );
}
