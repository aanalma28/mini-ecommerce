import { ArrowUpRight, ShoppingBag, Store as StoreIcon, TrendingUp, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { RealtimeRefresher } from "@/components/admin/realtime-refresher";
import { SalesChart } from "@/components/admin/sales-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSuperadmin } from "@/lib/auth/context";
import { formatIDR } from "@/lib/format";
import {
  getCartInsights,
  getHourlySales,
  getRecentOrders,
  getSalesMetrics,
  getSalesTimeseries,
  getTopProducts,
} from "@/lib/repositories/analytics";
import { getPlatformTotals } from "@/lib/repositories/dashboard";
import { listStoresForAdmin } from "@/lib/repositories/stores";
import type { OrderStatus } from "@/types/domain";

export const metadata: Metadata = {
  title: "Dashboard Superadmin",
  robots: { index: false, follow: false },
};

const statusLabel: Record<OrderStatus, string> = {
  pending: "Menunggu",
  whatsapp_sent: "WhatsApp",
  confirmed: "Dikonfirmasi",
  processing: "Diproses",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export default async function SuperadminDashboardPage() {
  await requireSuperadmin();

  const [totals, metrics, week, hourly, recent, pending, topProducts, insights] = await Promise.all(
    [
      getPlatformTotals(),
      getSalesMetrics({ days: 30 }),
      getSalesTimeseries({ days: 7 }),
      getHourlySales(),
      getRecentOrders({ limit: 8 }),
      listStoresForAdmin({ status: "pending", page: 1, perPage: 1 }),
      getTopProducts({ limit: 5 }),
      getCartInsights({ limit: 5 }),
    ],
  );

  const kpis = [
    {
      label: "Pendapatan hari ini",
      value: formatIDR(metrics.revenueToday),
      hint: `${metrics.ordersToday} order`,
      icon: Wallet,
    },
    {
      label: "Pendapatan 30 hari",
      value: formatIDR(metrics.revenue),
      hint: `${metrics.orders} order`,
      icon: TrendingUp,
    },
    {
      label: "Item terjual",
      value: String(metrics.itemsSold),
      hint: "30 hari terakhir",
      icon: ShoppingBag,
    },
    {
      label: "Toko aktif",
      value: String(totals.activeStores),
      hint: `${totals.stores} total toko`,
      icon: StoreIcon,
    },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Platform</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Ringkasan marketplace
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {pending.total > 0
              ? `${pending.total} toko menunggu persetujuan.`
              : "Semua pendaftaran toko sudah ditinjau."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <RealtimeRefresher />
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link href="/admin/superadmin/toko">
              Kelola toko
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label}>
            <CardHeader className="pb-2">
              <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
                <kpi.icon className="size-4" aria-hidden="true" />
              </span>
              <CardDescription>{kpi.label}</CardDescription>
              <CardTitle className="text-xl">{kpi.value}</CardTitle>
              <p className="text-xs text-muted-foreground">{kpi.hint}</p>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Penjualan 7 hari</CardTitle>
            <CardDescription>Seluruh toko, WIB.</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesChart data={week} title="Pendapatan platform" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Hari ini per jam</CardTitle>
            <CardDescription>Pola order seluruh platform.</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesChart data={hourly} title="Pendapatan per jam" compact />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Pesanan terbaru</CardTitle>
                <CardDescription>Lintas toko.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/superadmin/toko">Lihat toko</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Belum ada pesanan.</p>
            ) : (
              <ul className="divide-y">
                {recent.map((order) => (
                  <li
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-sm font-medium">#{order.order_number}</p>
                      <p className="text-xs text-muted-foreground">
                        {order.stores?.name ?? "Toko"} · {order.customer_name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{statusLabel[order.status]}</Badge>
                      <span className="text-sm font-medium">{formatIDR(order.total)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Kesehatan toko</CardTitle>
            <CardDescription>Ringkasan status platform.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Menunggu approval</span>
              <Badge variant={pending.total > 0 ? "default" : "secondary"}>{pending.total}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Toko aktif</span>
              <span className="font-medium">{totals.activeStores}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total toko</span>
              <span className="font-medium">{totals.stores}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total pesanan</span>
              <span className="font-medium">{totals.orders}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Produk terlaris platform</CardTitle>
            <CardDescription>Berdasarkan pendapatan.</CardDescription>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Belum ada penjualan.</p>
            ) : (
              <ul className="space-y-2">
                {topProducts.map((product) => (
                  <li
                    key={product.product_id}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="line-clamp-1">{product.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {product.units_sold} unit · {formatIDR(Number(product.revenue))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Insight keranjang platform</CardTitle>
            <CardDescription>Produk paling sering ditambahkan (7 hari).</CardDescription>
          </CardHeader>
          <CardContent>
            {insights.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Belum ada aktivitas keranjang.
              </p>
            ) : (
              <ul className="space-y-2">
                {insights.map((insight) => (
                  <li
                    key={insight.product_id ?? insight.slug}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="line-clamp-1">{insight.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {insight.adds_7d ?? 0} add · {insight.unique_sessions_7d ?? 0} sesi
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
