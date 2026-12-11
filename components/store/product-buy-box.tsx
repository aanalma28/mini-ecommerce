"use client";

import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart/context";
import type { CartItemInput } from "@/lib/cart/types";

export function ProductBuyBox({ item }: { item: CartItemInput | null }) {
  const { addItem, hydrated } = useCart();
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  if (!item) {
    return null;
  }

  const maxQty = Math.max(1, Math.min(item.stock, 99));

  function changeQty(next: number) {
    setQty(Math.min(maxQty, Math.max(1, next)));
  }

  function handleAdd() {
    if (!item) {
      return;
    }

    const result = addItem({ ...item, qty });

    if (!result.ok) {
      setMessage(result.message ?? "Gagal menambahkan ke keranjang.");
      return;
    }

    setMessage(null);
    setAdded(true);
    setQty(1);
    window.setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-lg border">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Kurangi jumlah"
            onClick={() => changeQty(qty - 1)}
            disabled={qty <= 1 || item.stock <= 0}
          >
            <Minus className="size-4" aria-hidden="true" />
          </Button>
          <span className="min-w-10 text-center text-sm font-medium" data-testid="product-qty">
            {qty}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Tambah jumlah"
            onClick={() => changeQty(qty + 1)}
            disabled={qty >= maxQty || item.stock <= 0}
          >
            <Plus className="size-4" aria-hidden="true" />
          </Button>
        </div>

        <Button
          type="button"
          onClick={handleAdd}
          disabled={!hydrated || item.stock <= 0}
          className="gap-2"
        >
          <ShoppingBag className="size-4" aria-hidden="true" />
          {item.stock <= 0 ? "Stok habis" : added ? "Ditambahkan" : "Tambah ke keranjang"}
        </Button>
      </div>

      {item.stock > 0 ? (
        <p className="text-xs text-muted-foreground">Stok tersedia: {item.stock}</p>
      ) : null}

      <p role="status" aria-live="polite" className="sr-only">
        {added ? "Produk ditambahkan ke keranjang." : ""}
      </p>

      {message ? (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      ) : null}
    </div>
  );
}
