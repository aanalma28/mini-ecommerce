import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LogoutButton } from "@/components/auth/logout-button";
import { SessionRefresher } from "@/components/auth/session-refresher";
import { AdminNav } from "@/components/admin/admin-nav";
import { Badge } from "@/components/ui/badge";
import { getAuthContext } from "@/lib/auth/context";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const context = await getAuthContext();

  if (!context) {
    // Coba pulihkan sesi lewat refresh token; route refresh akan membersihkan
    // cookie dan mengarahkan ke login jika sesi benar-benar tidak valid.
    redirect("/admin/refresh");
  }

  const homeHref = context.role === "superadmin" ? "/admin/superadmin" : "/admin/dashboard";
  const subtitle =
    context.role === "superadmin" ? "Superadmin platform" : (context.store?.name ?? "Toko");

  return (
    <div className="min-h-dvh bg-muted/20">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow"
      >
        Lewati ke konten
      </a>
      <SessionRefresher />
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex min-h-16 w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <Link href={homeHref} className="font-semibold tracking-tight">
              Mini E-Commerce
            </Link>
            <div className="mt-1 flex items-center gap-2">
              <Badge variant="secondary">
                {context.role === "superadmin" ? "Superadmin" : "Penjual"}
              </Badge>
              <span className="truncate text-xs text-muted-foreground">{subtitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {context.role === "seller" && context.store ? (
              <Link
                href={`/toko/${context.store.slug}`}
                className="hidden items-center gap-1 text-sm text-muted-foreground hover:text-foreground sm:flex"
              >
                Lihat toko
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>
            ) : null}
            <span className="hidden text-sm text-muted-foreground md:inline">
              {context.admin.email}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <AdminNav role={context.role} />

      <main id="konten" className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
