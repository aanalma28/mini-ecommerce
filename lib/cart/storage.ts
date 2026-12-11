import { emptyCart, parseCart } from "./core";
import type { CartState } from "./types";

export const CART_STORAGE_KEY = "me.cart.v2";
export const SESSION_STORAGE_KEY = "me.session.v1";

export function loadCart(): CartState {
  if (typeof window === "undefined") {
    return emptyCart();
  }

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);

    if (!raw) {
      return emptyCart();
    }

    return parseCart(JSON.parse(raw) as unknown);
  } catch {
    return emptyCart();
  }
}

export function saveCart(cart: CartState): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // Storage penuh/diblokir: state di memori tetap dipakai.
  }
}

export function ensureSessionId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const existing = window.localStorage.getItem(SESSION_STORAGE_KEY);

  if (existing) {
    return existing;
  }

  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  window.localStorage.setItem(SESSION_STORAGE_KEY, id);

  return id;
}

export function subscribeToCart(listener: (cart: CartState) => void): () => void {
  function handleStorage(event: StorageEvent) {
    if (event.key === CART_STORAGE_KEY) {
      listener(loadCart());
    }
  }

  window.addEventListener("storage", handleStorage);

  return () => window.removeEventListener("storage", handleStorage);
}
