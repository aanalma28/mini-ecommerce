"use client";

import { ShoppingBag } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart/context";
import type { CartItemInput } from "@/lib/cart/types";

export function AddToCartButton({
  item,
  qty = 1,
  label = "Tambah ke keranjang",
  size = "sm",
  className,
}: {
  item: CartItemInput | null;
  qty?: number;
  label?: string;
  size?: React.ComponentProps<typeof Button>["size"];
  className?: string;
}) {
  const { addItem, hydrated } = useCart();
  const [message, setMessage] = useState<string | null>(null);
  const [added, setAdded] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) {
        window.clearTimeout(timer.current);
      }
    };
  }, []);

  if (!item) {
    return null;
  }

  const disabled = !hydrated || item.stock <= 0;

  function handleClick() {
    if (!item) {
      return;
    }

    const result = addItem({ ...item, qty });

    if (!result.ok) {
      setMessage(result.message ?? "Gagal menambahkan ke keranjang.");
      setAdded(false);
      return;
    }

    setMessage(null);
    setAdded(true);

    if (timer.current) {
      window.clearTimeout(timer.current);
    }

    timer.current = window.setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div className={className}>
      <Button type="button" size={size} onClick={handleClick} disabled={disabled} className="gap-2">
        <ShoppingBag className="size-4" aria-hidden="true" />
        {item.stock <= 0 ? "Stok habis" : added ? "Ditambahkan" : label}
      </Button>
      {message ? (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {message}
        </p>
      ) : null}
    </div>
  );
}
