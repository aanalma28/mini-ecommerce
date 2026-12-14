/**
 * Riwayat pesanan pembeli di localStorage (tanpa login).
 *
 * Yang disimpan hanya token checkout + ringkasan tampilan. Token adalah UUID
 * acak yang berfungsi seperti "nomor resi rahasia": siapa pun yang memegangnya
 * bisa membuka invoice. Status selalu diambil terbaru dari server lewat
 * /api/orders/status, sehingga perubahan status oleh penjual ikut terlihat.
 */

export const ORDER_HISTORY_STORAGE_KEY = "me.orders.v1";
export const ORDER_HISTORY_LIMIT = 50;
const CHANGE_EVENT = "me:order-history";

export type OrderSnapshot = {
  orderNumber: string;
  storeName: string;
  storeSlug: string;
  status: string;
  subtotal: number;
  shippingCost: number;
  shippingPending: boolean;
  total: number;
  itemCount: number;
  itemNames: string[];
  updatedAt: string;
};

export type OrderHistoryEntry = {
  checkoutToken: string;
  createdAt: string;
  orders: OrderSnapshot[];
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isCheckoutToken(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

function toNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function parseSnapshot(raw: unknown): OrderSnapshot | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }

  const row = raw as Record<string, unknown>;

  if (typeof row.orderNumber !== "string" || !row.orderNumber) {
    return null;
  }

  return {
    orderNumber: row.orderNumber,
    storeName: String(row.storeName ?? "Toko"),
    storeSlug: String(row.storeSlug ?? ""),
    status: String(row.status ?? "whatsapp_sent"),
    subtotal: toNumber(row.subtotal),
    shippingCost: toNumber(row.shippingCost),
    shippingPending: Boolean(row.shippingPending),
    total: toNumber(row.total),
    itemCount: toNumber(row.itemCount),
    itemNames: Array.isArray(row.itemNames) ? row.itemNames.map(String).slice(0, 5) : [],
    updatedAt: String(row.updatedAt ?? ""),
  };
}

export function parseOrderHistory(raw: unknown): OrderHistoryEntry[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const seen = new Set<string>();
  const entries: OrderHistoryEntry[] = [];

  for (const item of raw) {
    if (typeof item !== "object" || item === null) {
      continue;
    }

    const row = item as Record<string, unknown>;

    if (!isCheckoutToken(row.checkoutToken) || seen.has(row.checkoutToken)) {
      continue;
    }

    seen.add(row.checkoutToken);
    entries.push({
      checkoutToken: row.checkoutToken,
      createdAt: String(row.createdAt ?? ""),
      orders: Array.isArray(row.orders)
        ? row.orders.map(parseSnapshot).filter((order): order is OrderSnapshot => order !== null)
        : [],
    });
  }

  return sortHistory(entries).slice(0, ORDER_HISTORY_LIMIT);
}

function sortHistory(entries: OrderHistoryEntry[]): OrderHistoryEntry[] {
  return [...entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** String mentah dari localStorage; stabil untuk useSyncExternalStore. */
export function readOrderHistoryRaw(): string {
  try {
    return window.localStorage.getItem(ORDER_HISTORY_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function parseOrderHistoryRaw(raw: string): OrderHistoryEntry[] {
  try {
    return raw ? parseOrderHistory(JSON.parse(raw) as unknown) : [];
  } catch {
    return [];
  }
}

export function loadOrderHistory(): OrderHistoryEntry[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(ORDER_HISTORY_STORAGE_KEY);
    return raw ? parseOrderHistory(JSON.parse(raw) as unknown) : [];
  } catch {
    return [];
  }
}

function saveOrderHistory(entries: OrderHistoryEntry[]): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(
      ORDER_HISTORY_STORAGE_KEY,
      JSON.stringify(sortHistory(entries).slice(0, ORDER_HISTORY_LIMIT)),
    );
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Storage penuh/diblokir: riwayat tidak tersimpan, invoice tetap bisa dibuka via link.
  }
}

/** Tambah atau perbarui satu checkout di riwayat. */
export function upsertOrderHistory(entry: OrderHistoryEntry): void {
  const current = loadOrderHistory();
  const existing = current.find((item) => item.checkoutToken === entry.checkoutToken);
  const next = current.filter((item) => item.checkoutToken !== entry.checkoutToken);

  next.push({
    ...entry,
    // Pertahankan tanggal awal bila sudah pernah tersimpan.
    createdAt: existing?.createdAt || entry.createdAt,
  });
  saveOrderHistory(next);
}

/** Terapkan data terbaru dari server ke riwayat lokal. */
export function applyOrderStatuses(latest: Record<string, OrderSnapshot[]>): OrderHistoryEntry[] {
  const next = loadOrderHistory().map((entry) =>
    latest[entry.checkoutToken]?.length ? { ...entry, orders: latest[entry.checkoutToken] } : entry,
  );

  saveOrderHistory(next);
  return sortHistory(next);
}

export function removeOrderHistory(checkoutToken: string): void {
  saveOrderHistory(loadOrderHistory().filter((item) => item.checkoutToken !== checkoutToken));
}

export function subscribeToOrderHistory(listener: () => void): () => void {
  function handleStorage(event: StorageEvent) {
    if (event.key === ORDER_HISTORY_STORAGE_KEY) {
      listener();
    }
  }

  window.addEventListener("storage", handleStorage);
  window.addEventListener(CHANGE_EVENT, listener);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CHANGE_EVENT, listener);
  };
}
