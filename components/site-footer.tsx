import Link from "next/link";

import { siteConfig } from "@/lib/site";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr] lg:px-8">
        <div className="space-y-3">
          <p className="text-sm font-semibold">{siteConfig.name}</p>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            {siteConfig.description}
          </p>
        </div>

        <div className="flex flex-wrap items-start gap-x-6 gap-y-2 text-sm md:justify-end">
          <Link className="text-muted-foreground hover:text-foreground" href="/#katalog">
            Katalog
          </Link>
          <Link className="text-muted-foreground hover:text-foreground" href="/#cara-kerja">
            Cara kerja
          </Link>
          <Link className="text-muted-foreground hover:text-foreground" href="/cart">
            Keranjang
          </Link>
        </div>
      </div>

      <div className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {year} {siteConfig.name}. Semua hak dilindungi.
          </p>
          <p>Dibuat untuk belanja yang cepat dan sederhana.</p>
        </div>
      </div>
    </footer>
  );
}
