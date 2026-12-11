import type { Metadata } from "next";
import Link from "next/link";

import { OrderStatusSelect } from "@/components/admin/order-status-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireSeller } from "@/lib/auth/context";
import { formatIDR } from "@/lib/format";
import { listOrdersByStore } from "@/lib/repositories/orders";
import type { OrderStatus } from "@/types/domain";

export const metadata: Metadata = {
  title: "Pesanan",
  robots: { index: false, follow: false },
};

const statusLabel: Record<OrderStatus, string> = {
  pending: "Menunggu",
  whatsapp_sent: "WhatsApp terkirim",
  confirmed: "Dikonfirmasi",
  processing: "Diproses",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const statusVariant: Record<OrderStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  whatsapp_sent: "outline",
  confirmed: "default",
  processing: "default",
  shipped: "default",
  completed: "secondary",
  cancelled: "destructive",
};

function parseStatus(value: string | string[] | undefined): OrderStatus | undefined {
  return typeof value === "string" && value in statusLabel ? (value as OrderStatus) : undefined;
}

export default async function SellerOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const { store } = await requireSeller();
  const params = await searchParams;
  const status = parseStatus(params.status);
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const orders = await listOrdersByStore(store.id, { status, page, perPage: 20 });
  const totalPages = Math.max(1, Math.ceil(orders.total / orders.perPage));

  function pageHref(nextPage: number): string {
    const query = new URLSearchParams();

    if (status) query.set("status", status);
    query.set("page", String(nextPage));

    return `/admin/pesanan?${query.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Penjualan</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Pesanan</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {orders.total} pesanan di toko {store.name}.
        </p>
      </div>

      <Card>
        <CardContent className="pt-4">
          <form action="/admin/pesanan" method="get" className="flex flex-col gap-2 sm:flex-row">
            <select
              name="status"
              defaultValue={status ?? ""}
              aria-label="Filter status pesanan"
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:w-52"
            >
              <option value="">Semua status</option>
              {Object.entries(statusLabel).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <Button type="submit" variant="outline">
              Terapkan
            </Button>
          </form>
        </CardContent>
      </Card>

      {orders.items.length === 0 ? (
        <Card>
          <CardContent className="px-6 py-12 text-center">
            <p className="font-medium">Belum ada pesanan</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Pesanan pembeli akan muncul di sini.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {orders.items.map((order) => (
            <li key={order.id}>
              <Card>
                <CardHeader className="border-b">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">#{order.order_number}</CardTitle>
                      <CardDescription>
                        {order.customer_name} · {order.customer_phone}
                      </CardDescription>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={statusVariant[order.status]}>
                        {statusLabel[order.status]}
                      </Badge>
                      <OrderStatusSelect orderId={order.id} status={order.status} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pt-4">
                  <ul className="space-y-1 text-sm">
                    {order.order_items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-2">
                        <span>
                          {item.product_name}{" "}
                          <span className="text-muted-foreground">×{item.quantity}</span>
                        </span>
                        <span>{formatIDR(item.unit_price * item.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-end justify-between gap-2 border-t pt-3">
                    <div className="text-sm">
                      <p className="text-muted-foreground">
                        {new Date(order.created_at).toLocaleString("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.shipping_pending
                          ? "Ongkir dikonfirmasi penjual"
                          : `Ongkir ${formatIDR(order.shipping_cost)}`}
                      </p>
                    </div>
                    <p className="font-semibold">{formatIDR(order.total)}</p>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Halaman {orders.page} dari {totalPages}
          </p>
          <div className="flex gap-2">
            {orders.page > 1 ? (
              <Button asChild variant="outline" size="sm">
                <Link href={pageHref(orders.page - 1)}>Sebelumnya</Link>
              </Button>
            ) : null}
            {orders.page < totalPages ? (
              <Button asChild variant="outline" size="sm">
                <Link href={pageHref(orders.page + 1)}>Berikutnya</Link>
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
