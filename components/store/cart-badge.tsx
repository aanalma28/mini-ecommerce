"use client";

import { useCart } from "@/lib/cart/context";

export function CartBadge() {
  const { count, hydrated } = useCart();

  if (!hydrated || count === 0) {
    return null;
  }

  return (
    <span
      data-testid="cart-count"
      aria-label={`${count} item di keranjang`}
      className="ml-1 flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[0.65rem] font-semibold text-primary-foreground"
    >
      {count}
    </span>
  );
}
