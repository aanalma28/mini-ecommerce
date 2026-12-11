import { CART_VERSION, type CartState } from "./types";
import { CART_STORAGE_KEY, loadCart, saveCart } from "./storage";

const SERVER_CART: CartState = {
  version: CART_VERSION,
  items: [],
  updatedAt: "1970-01-01T00:00:00.000Z",
};

let cachedCart: CartState | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

function getSnapshot(): CartState {
  if (typeof window === "undefined") {
    return SERVER_CART;
  }

  cachedCart ??= loadCart();

  return cachedCart;
}

function getServerSnapshot(): CartState {
  return SERVER_CART;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  function handleStorage(event: StorageEvent) {
    if (event.key === CART_STORAGE_KEY) {
      cachedCart = loadCart();
      emit();
    }
  }

  window.addEventListener("storage", handleStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function commit(next: CartState): void {
  cachedCart = next;
  saveCart(next);
  emit();
}

export const cartStore = {
  getSnapshot,
  getServerSnapshot,
  subscribe,
  commit,
};

/** Menandai kapan komponen sudah berjalan di client. */
export function subscribeHydration(): () => void {
  return () => undefined;
}

export function getClientSnapshot(): boolean {
  return true;
}

export function getServerFalseSnapshot(): boolean {
  return false;
}
