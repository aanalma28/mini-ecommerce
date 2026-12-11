import { ShoppingBag, Store as StoreIcon, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { StoreStatusActions } from "@/components/auth/store-status-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { requireSuperadmin } from "@/lib/auth/context";
import { formatIDR } from "@/lib/format";
import { getPlatformTotals } from "@/lib/repositories/dashboard";
import { listStoresForAdmin } from "@/lib/repositories/stores";
import type { StoreStatus } from "@/types/domain";

export const metadata: Metadata = {
  title: "Manajemen Toko",
  robots: { index: false, follow: false },
};

const statusLabel: Record<StoreStatus, string> = {
  pending: "Menunggu",
  active: "Aktif",
  suspended: "Nonaktif",
};

const statusVariant: Record<StoreStatus, "default" | "secondary" | "destructive"> = {
  pending: "secondary",
  active: "default",
  suspended: "destructive",
};

function parseStatus(value: string | string[] | undefined): StoreStatus | undefined {
  return value === "pending" || value === "active" || value === "suspended" ? value : undefined;
}

export default async function SuperadminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireSuperadmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const status = parseStatus(params.status);
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const [totals, stores, pending] = await Promise.all([
    getPlatformTotals(),
    listStoresForAdmin({ q, status, page, perPage: 20 }),
    listStoresForAdmin({ status: "pending", page: 1, perPage: 1 }),
  ]);
  const pendingCount = pending.total;
  const totalPages = Math.max(1, Math.ceil(stores.total / stores.perPage));

  function pageHref(nextPage: number): string {
    const query = new URLSearchParams();

    if (q) query.set("q", q);
    if (status) query.set("status", status);
    query.set("page", String(nextPage));

    return `/admin/superadmin/toko?${query.toString()}`;
  }

  const stats = [
    {
      label: "Total toko",
      value: String(totals.stores),
      hint: `${totals.activeStores} aktif`,
      icon: StoreIcon,
    },
    {
      label: "Pesanan",
      value: String(totals.orders),
      hint: "Semua toko",
      icon: ShoppingBag,
    },
    {
      label: "Pendapatan 30 hari",
      value: formatIDR(totals.revenue30d),
      hint: "Semua toko",
      icon: Wallet,
    },
  ] as const;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Platform</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Manajemen toko</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {pendingCount > 0
            ? `${pendingCount} toko menunggu persetujuan.`
            : "Semua pendaftaran toko sudah ditinjau."}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2">
              <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
                <stat.icon className="size-4" aria-hidden="true" />
              </span>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-xl">{stat.value}</CardTitle>
              <p className="text-xs text-muted-foreground">{stat.hint}</p>
            </CardHeader>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar toko</CardTitle>
          <CardDescription>
            Setujui pendaftaran baru atau nonaktifkan toko yang melanggar aturan.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            action="/admin/superadmin/toko"
            method="get"
            className="flex flex-col gap-2 sm:flex-row"
          >
            <Input name="q" placeholder="Cari nama toko…" defaultValue={q} aria-label="Cari toko" />
            <select
              name="status"
              defaultValue={status ?? ""}
              aria-label="Filter status toko"
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:w-40"
            >
              <option value="">Semua status</option>
              <option value="pending">Menunggu</option>
              <option value="active">Aktif</option>
              <option value="suspended">Nonaktif</option>
            </select>
            <Button type="submit" variant="outline">
              Terapkan
            </Button>
          </form>

          <p className="text-sm text-muted-foreground">
            Menampilkan {stores.items.length} dari {stores.total} toko.
          </p>

          {stores.items.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Tidak ada toko yang cocok dengan filter.
            </p>
          ) : (
            <ul className="divide-y">
              {stores.items.map((store) => {
                const canActivate = Boolean(store.origin_city && store.origin_postal_code);

                return (
                  <li
                    key={store.id}
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{store.name}</p>
                        <Badge variant={statusVariant[store.status]}>
                          {statusLabel[store.status]}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">/toko/{store.slug}</p>
                      <p className="text-xs text-muted-foreground">
                        {[store.origin_city, store.origin_province].filter(Boolean).join(", ") ||
                          "Origin belum lengkap"}
                        {store.origin_postal_code ? ` · ${store.origin_postal_code}` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Terdaftar{" "}
                        {new Date(store.created_at).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                      {!canActivate ? (
                        <p className="text-xs text-destructive">
                          Lengkapi kota dan kode pos asal sebelum mengaktifkan.
                        </p>
                      ) : null}
                    </div>

                    <div className="shrink-0">
                      <StoreStatusActions
                        storeId={store.id}
                        status={store.status}
                        canActivate={canActivate}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3 border-t pt-4">
              <p className="text-sm text-muted-foreground">
                Halaman {stores.page} dari {totalPages}
              </p>
              <div className="flex gap-2">
                {stores.page > 1 ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={pageHref(stores.page - 1)}>Sebelumnya</Link>
                  </Button>
                ) : null}
                {stores.page < totalPages ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={pageHref(stores.page + 1)}>Berikutnya</Link>
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
