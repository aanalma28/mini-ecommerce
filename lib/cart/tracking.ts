import { ensureSessionId } from "./storage";

type TrackedEvent = {
  storeId: string;
  productId?: string | null;
  eventType: "add" | "update" | "remove" | "clear";
  quantity?: number;
  unitPrice?: number;
};

/** Fire-and-forget; kegagalan tracking tidak boleh mengganggu cart. */
export function trackCartEvent(event: TrackedEvent): void {
  const sessionId = ensureSessionId();

  if (!sessionId) {
    return;
  }

  const referrer = typeof window === "undefined" ? undefined : window.location.pathname;

  void fetch("/api/cart-events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      storeId: event.storeId,
      sessionId,
      productId: event.productId ?? null,
      eventType: event.eventType,
      quantity: event.quantity ?? 1,
      unitPrice: event.unitPrice,
      referrer,
    }),
  }).catch(() => {
    // Abaikan kegagalan tracking.
  });
}
