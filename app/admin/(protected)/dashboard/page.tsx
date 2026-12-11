import { ArrowUpRight, Eye, Package, ShoppingBag, TrendingUp, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { RealtimeRefresher } from "@/components/admin/realtime-refresher";
import { SalesChart } from "@/components/admin/sales-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSeller } from "@/lib/auth/context";
import { formatIDR } from "@/lib/format";
import {
  getCartInsights,
  getHourlySales,
  getRecentOrders,
  getSalesMetrics,
  getSalesTimeseries,
  getTopProducts,
} from "@/lib/repositories/analytics";
import { listLowStockProducts } from "@/lib/repositories/products";
import type { OrderStatus } from "@/types/domain";

export const metadata: Metadata = {
  title: "Dashboard Penjual",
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

export default async function SellerDashboardPage() {
  const { admin, store } = await requireSeller();
  const [metrics, week, hourly, recent, lowStock, insights, topProducts] = await Promise.all([
    getSalesMetrics({ storeId: store.id, days: 30 }),
    getSalesTimeseries({ storeId: store.id, days: 7 }),
    getHourlySales(store.id),
    getRecentOrders({ storeId: store.id, limit: 5 }),
    listLowStockProducts(store.id, store.low_stock_threshold, 6),
    getCartInsights({ storeId: store.id, limit: 5 }),
    getTopProducts({ storeId: store.id, limit: 5 }),
  ]);

  const kpis = [
    {
      label: "Pendapatan hari ini",
      value: formatIDR(metrics.revenueToday),
      hint: `${metrics.ordersToday} order hari ini`,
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
      label: "Rata-rata order",
      value: formatIDR(metrics.avgOrderValue),
      hint: "AOV 30 hari",
      icon: Package,
    },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Selamat datang,</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            {admin.full_name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ringkasan toko <span className="font-medium text-foreground">{store.name}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <RealtimeRefresher />
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link href={`/toko/${store.slug}`}>
              <Eye className="size-4" aria-hidden="true" />
              Lihat toko
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">Toko aktif</Badge>
        <Badge variant="outline">/toko/{store.slug}</Badge>
        <Badge variant="outline">Stok rendah ≤ {store.low_stock_threshold}</Badge>
        <Button asChild variant="ghost" size="sm" className="gap-1">
          <Link href="/admin/pengaturan">
            Pengaturan toko
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </Button>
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
            <CardDescription>Pendapatan per hari dalam WIB.</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesChart data={week} title="Pendapatan 7 hari" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Hari ini per jam</CardTitle>
            <CardDescription>Pola order hari ini.</CardDescription>
          </CardHeader>
          <CardContent>
            <SalesChart data={hourly} title="Pendapatan per jam" compact />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Pesanan terbaru</CardTitle>
                <CardDescription>5 pesanan terakhir.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/pesanan">Lihat semua</Link>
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
                        {order.customer_name} · {order.order_items.length} item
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
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Stok rendah</CardTitle>
                <CardDescription>Perlu segera diisi ulang.</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/products">Kelola</Link>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {lowStock.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Semua stok aman.</p>
            ) : (
              <ul className="space-y-2">
                {lowStock.map((product) => (
                  <li key={product.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="line-clamp-1">{product.name}</span>
                    <Badge variant={product.stock === 0 ? "destructive" : "secondary"}>
                      {product.stock}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Produk terlaris</CardTitle>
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
            <CardTitle className="text-base">Insight keranjang</CardTitle>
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
            <p className="mt-3 text-xs text-muted-foreground">
              Insight mencatat event anonim tanpa nama/email/HP pembeli.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
