"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";

import { CartBadge } from "@/components/store/cart-badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useCart } from "@/lib/cart/context";
import { formatIDR } from "@/lib/format";

export function CartSheet() {
  const { groups, count, subtotal } = useCart();

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <ShoppingBag className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Keranjang</span>
          <span className="sr-only sm:hidden">Keranjang belanja</span>
          <CartBadge />
        </Button>
      </SheetTrigger>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {count} item di keranjang
      </span>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Keranjang</SheetTitle>
          <SheetDescription>
            {count > 0 ? `${count} item dari ${groups.length} toko` : "Belum ada item."}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4">
          {groups.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
              <ShoppingBag className="size-8" aria-hidden="true" />
              <p>Keranjang masih kosong.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {groups.map((group) => (
                <div key={group.storeId} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/toko/${group.storeSlug}`}
                      className="text-sm font-medium hover:underline"
                    >
                      {group.storeName}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {formatIDR(group.subtotal)}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {group.items.map((item) => (
                      <li
                        key={item.productId}
                        className="flex items-start justify-between gap-2 text-sm"
                      >
                        <span className="line-clamp-2">
                          {item.name} <span className="text-muted-foreground">×{item.qty}</span>
                        </span>
                        <span className="shrink-0 text-xs">{formatIDR(item.price * item.qty)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3 border-t p-4">
          <div className="flex items-center justify-between font-medium">
            <span>Subtotal</span>
            <span>{formatIDR(subtotal)}</span>
          </div>
          <SheetClose asChild>
            <Button asChild className="w-full">
              <Link href="/cart">Lihat keranjang</Link>
            </Button>
          </SheetClose>
          <p className="text-center text-xs text-muted-foreground">
            Ongkir dan pesan WhatsApp dihitung per toko saat checkout.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
