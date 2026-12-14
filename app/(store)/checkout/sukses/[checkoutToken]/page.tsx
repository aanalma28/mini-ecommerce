import { CheckCircle2, MessageCircle, ReceiptText, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { RememberOrder } from "@/components/orders/remember-order";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatIDR } from "@/lib/format";
import { buyerStatusLabel, buyerStatusTone } from "@/lib/orders/status";
import { isCheckoutToken } from "@/lib/orders/history";
import { listOrdersByCheckoutToken, toOrderSnapshot } from "@/lib/repositories/orders";
import { buildOrderWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pesanan Diterima",
  robots: { index: false, follow: false },
};

export default async function CheckoutSuccessPage({
  params,
}: {
  params: Promise<{ checkoutToken: string }>;
}) {
  const { checkoutToken } = await params;

  if (!isCheckoutToken(checkoutToken)) {
    notFound();
  }

  const orders = await listOrdersByCheckoutToken(checkoutToken);

  if (orders.length === 0) {
    notFound();
  }

  const first = orders[0];

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <RememberOrder
        checkoutToken={checkoutToken}
        createdAt={first.created_at}
        orders={orders.map(toOrderSnapshot)}
      />
      <div className="text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">Pesanan dibuat</h1>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
          {orders.length === 1
            ? "Pesanan Anda sudah tercatat."
            : `Pesanan Anda dipecah menjadi ${orders.length} toko.`}{" "}
          Lanjutkan ke WhatsApp masing-masing penjual untuk konfirmasi.
        </p>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Data pengiriman</CardTitle>
          <CardDescription>
            {first.customer_name} · {first.customer_phone}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {[
            first.address_line,
            first.village,
            first.district,
            first.city,
            first.province,
            first.postal_code,
          ]
            .filter(Boolean)
            .join(", ")}
        </CardContent>
      </Card>

      <div className="mt-4 space-y-4">
        {orders.map((order) => {
          const whatsapp = buildOrderWhatsAppUrl(order);

          return (
            <Card key={order.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{order.stores?.name ?? "Toko"}</CardTitle>
                    <CardDescription>#{order.order_number}</CardDescription>
                  </div>
                  <Badge className={buyerStatusTone(order.status)}>
                    {buyerStatusLabel(order.status)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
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

                <div className="space-y-1 border-t pt-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatIDR(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ongkir</span>
                    <span>
                      {order.shipping_pending
                        ? "Dikonfirmasi penjual"
                        : formatIDR(order.shipping_cost)}
                    </span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span>Total</span>
                    <span>{formatIDR(order.total)}</span>
                  </div>
                </div>

                <Button asChild className="w-full gap-2">
                  <a href={whatsapp?.url ?? "#"} target="_blank" rel="noreferrer">
                    <MessageCircle className="size-4" aria-hidden="true" />
                    Buka WhatsApp penjual
                  </a>
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button asChild variant="outline" className="gap-2">
          <Link href="/pesanan">
            <ReceiptText className="size-4" aria-hidden="true" />
            Riwayat pesanan
          </Link>
        </Button>
        <Button asChild variant="outline" className="gap-2">
          <Link href="/">
            <ShoppingBag className="size-4" aria-hidden="true" />
            Kembali ke marketplace
          </Link>
        </Button>
      </div>
    </div>
  );
}
