"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";

import {
  addItem as addItemToCart,
  cartCount,
  cartSubtotal,
  clearCart as clearCartItems,
  groupByStore,
  removeItem as removeItemFromCart,
  updateQty as updateItemQty,
} from "./core";
import { ensureSessionId } from "./storage";
import { trackCartEvent } from "./tracking";
import { cartStore, getClientSnapshot, getServerFalseSnapshot, subscribeHydration } from "./store";
import type { CartItemInput, CartStoreGroup } from "./types";

type CartContextValue = {
  count: number;
  subtotal: number;
  groups: CartStoreGroup[];
  hydrated: boolean;
  addItem: (item: CartItemInput) => { ok: boolean; message?: string };
  updateQty: (productId: string, qty: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const cart = useSyncExternalStore(
    cartStore.subscribe,
    cartStore.getSnapshot,
    cartStore.getServerSnapshot,
  );
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    getClientSnapshot,
    getServerFalseSnapshot,
  );

  useEffect(() => {
    ensureSessionId();
  }, []);

  const addItem = useCallback((item: CartItemInput) => {
    const result = addItemToCart(cartStore.getSnapshot(), item);

    if (!result.error) {
      cartStore.commit(result.cart);
      trackCartEvent({
        storeId: item.storeId,
        productId: item.productId,
        eventType: "add",
        quantity: item.qty ?? 1,
        unitPrice: item.price,
      });
    }

    return { ok: !result.error, message: result.error };
  }, []);

  const updateQty = useCallback((productId: string, qty: number) => {
    const before = cartStore.getSnapshot().items.find((item) => item.productId === productId);
    const result = updateItemQty(cartStore.getSnapshot(), productId, qty);

    if (!result.error) {
      cartStore.commit(result.cart);

      if (before) {
        const removed = qty <= 0 || before.stock <= 0;

        trackCartEvent({
          storeId: before.storeId,
          productId: before.productId,
          eventType: removed ? "remove" : "update",
          quantity: removed ? 1 : qty,
          unitPrice: before.price,
        });
      }
    }
  }, []);

  const removeItem = useCallback((productId: string) => {
    const before = cartStore.getSnapshot().items.find((item) => item.productId === productId);
    const result = removeItemFromCart(cartStore.getSnapshot(), productId);
    cartStore.commit(result.cart);

    if (before) {
      trackCartEvent({
        storeId: before.storeId,
        productId: before.productId,
        eventType: "remove",
        quantity: 1,
        unitPrice: before.price,
      });
    }
  }, []);

  const clearCart = useCallback(() => {
    const snapshot = cartStore.getSnapshot();
    const storeIds = [...new Set(snapshot.items.map((item) => item.storeId))];
    const result = clearCartItems(snapshot);
    cartStore.commit(result.cart);

    for (const storeId of storeIds) {
      trackCartEvent({ storeId, eventType: "clear" });
    }
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      count: cartCount(cart),
      subtotal: cartSubtotal(cart),
      groups: groupByStore(cart),
      hydrated,
      addItem,
      updateQty,
      removeItem,
      clearCart,
    }),
    [addItem, cart, clearCart, hydrated, removeItem, updateQty],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart harus dipakai di dalam CartProvider.");
  }

  return context;
}
