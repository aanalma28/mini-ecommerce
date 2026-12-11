"use client";

import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/lib/cart/context";
import { formatIDR } from "@/lib/format";

export function CartView() {
  const { groups, count, subtotal, hydrated, updateQty, removeItem, clearCart } = useCart();

  if (!hydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-muted">
            <ShoppingBag className="size-6" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-lg font-medium">Keranjang masih kosong</p>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              Tambahkan produk dari marketplace. Keranjang tersimpan otomatis di perangkat ini.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/produk">Jelajahi produk</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-start">
      <div className="space-y-4">
        {groups.map((group) => (
          <Card key={group.storeId}>
            <CardHeader className="border-b">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">
                    <Link href={`/toko/${group.storeSlug}`} className="hover:underline">
                      {group.storeName}
                    </Link>
                  </CardTitle>
                  <CardDescription>{group.items.length} produk</CardDescription>
                </div>
                <p className="text-sm font-medium">{formatIDR(group.subtotal)}</p>
              </div>
            </CardHeader>
            <CardContent className="divide-y p-0">
              {group.items.map((item) => {
                const maxQty = Math.max(1, Math.min(item.stock, 99));

                return (
                  <div key={item.productId} data-testid="cart-item" className="flex gap-3 p-4">
                    <Link
                      href={`/toko/${item.storeSlug}/produk/${item.slug}`}
                      className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted"
                    >
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex h-full items-center justify-center text-muted-foreground">
                          <ShoppingBag className="size-4" aria-hidden="true" />
                        </span>
                      )}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/toko/${item.storeSlug}/produk/${item.slug}`}
                            className="line-clamp-2 text-sm font-medium hover:underline"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-muted-foreground">{formatIDR(item.price)}</p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Hapus ${item.name}`}
                          onClick={() => removeItem(item.productId)}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center rounded-lg border">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Kurangi jumlah"
                            disabled={item.qty <= 1}
                            onClick={() => updateQty(item.productId, item.qty - 1)}
                          >
                            <Minus className="size-3.5" aria-hidden="true" />
                          </Button>
                          <span className="min-w-8 text-center text-sm" data-testid="cart-qty">
                            {item.qty}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Tambah jumlah"
                            disabled={item.qty >= maxQty}
                            onClick={() => updateQty(item.productId, item.qty + 1)}
                          >
                            <Plus className="size-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                        <p className="text-sm font-medium">{formatIDR(item.price * item.qty)}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="lg:sticky lg:top-24">
        <CardHeader>
          <CardTitle>Ringkasan</CardTitle>
          <CardDescription>
            {count} item dari {groups.length} toko
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-medium">{formatIDR(subtotal)}</span>
          </div>
          <div className="flex items-center justify-between border-t pt-3">
            <span className="font-medium">Total</span>
            <span className="text-lg font-semibold">{formatIDR(subtotal)}</span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Ongkir dihitung per toko pada langkah checkout. Pesanan dan pesan WhatsApp dipisahkan
            otomatis per toko.
          </p>
          <Button asChild className="w-full">
            <Link href="/checkout">Lanjut ke checkout</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => {
              if (window.confirm("Kosongkan keranjang?")) {
                clearCart();
              }
            }}
          >
            Kosongkan keranjang
          </Button>
          <Button asChild variant="ghost" className="w-full">
            <Link href="/produk">Lanjut belanja</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
