import { ShoppingBag, Store } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          aria-label={`${siteConfig.name} — beranda`}
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Store className="size-5" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight">{siteConfig.name}</span>
        </Link>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 sm:flex">
          <Button asChild variant="ghost" size="sm">
            <Link href="/#katalog">Katalog</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/#cara-kerja">Cara kerja</Link>
          </Button>
        </nav>

        <Button asChild variant="outline" size="sm" className="gap-2">
          <Link href="/cart">
            <ShoppingBag className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Keranjang</span>
            <span className="sr-only sm:hidden">Keranjang belanja</span>
          </Link>
        </Button>
      </div>
    </header>
  );
}
