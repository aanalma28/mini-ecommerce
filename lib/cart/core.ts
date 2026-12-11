import {
  CART_VERSION,
  MAX_CART_ITEMS,
  MAX_CART_STORES,
  MAX_ITEM_QTY,
  type CartItem,
  type CartItemInput,
  type CartMutation,
  type CartState,
  type CartStoreGroup,
} from "./types";

export function emptyCart(): CartState {
  return {
    version: CART_VERSION,
    items: [],
    updatedAt: new Date().toISOString(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function safeInteger(value: unknown, min: number, max: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  const integer = Math.trunc(value);
  return integer < min || integer > max ? null : integer;
}

function sanitizeItem(value: unknown): CartItem | null {
  if (!isRecord(value)) {
    return null;
  }

  const stock = safeInteger(value.stock, 0, 1_000_000);
  const qty = safeInteger(value.qty, 1, MAX_ITEM_QTY);
  const price = typeof value.price === "number" ? value.price : Number.NaN;

  if (
    !nonEmptyString(value.productId) ||
    !nonEmptyString(value.storeId) ||
    !nonEmptyString(value.storeSlug) ||
    !nonEmptyString(value.storeName) ||
    !nonEmptyString(value.slug) ||
    !nonEmptyString(value.name) ||
    !Number.isFinite(price) ||
    price < 0 ||
    stock === null ||
    qty === null
  ) {
    return null;
  }

  return {
    productId: value.productId,
    storeId: value.storeId,
    storeSlug: value.storeSlug,
    storeName: value.storeName,
    slug: value.slug,
    name: value.name,
    price,
    imageUrl: nonEmptyString(value.imageUrl) ? value.imageUrl : null,
    stock,
    qty: Math.min(qty, Math.max(stock, 1)),
    addedAt: nonEmptyString(value.addedAt) ? value.addedAt : new Date().toISOString(),
  };
}

export function parseCart(value: unknown): CartState {
  if (!isRecord(value) || value.version !== CART_VERSION || !Array.isArray(value.items)) {
    return emptyCart();
  }

  const seen = new Set<string>();
  const items: CartItem[] = [];

  for (const raw of value.items) {
    const item = sanitizeItem(raw);

    if (!item || seen.has(item.productId) || items.length >= MAX_CART_ITEMS) {
      continue;
    }

    seen.add(item.productId);
    items.push(item);
  }

  const allowedStores = new Set<string>();
  const limited: CartItem[] = [];

  for (const item of items) {
    if (!allowedStores.has(item.storeId)) {
      if (allowedStores.size >= MAX_CART_STORES) {
        continue;
      }

      allowedStores.add(item.storeId);
    }

    limited.push(item);
  }

  return {
    version: CART_VERSION,
    items: limited,
    updatedAt: nonEmptyString(value.updatedAt) ? value.updatedAt : new Date().toISOString(),
  };
}

export function clampQty(qty: number, stock: number): number {
  const max = Math.max(1, Math.min(MAX_ITEM_QTY, Math.trunc(stock)));

  return Math.min(max, Math.max(1, Math.trunc(qty)));
}

function withItems(cart: CartState, items: CartItem[]): CartState {
  return { ...cart, items, updatedAt: new Date().toISOString() };
}

export function addItem(cart: CartState, input: CartItemInput): CartMutation {
  if (!Number.isFinite(input.price) || input.price < 0) {
    return { cart, error: "Harga produk tidak valid." };
  }

  if (!Number.isFinite(input.stock) || input.stock <= 0) {
    return { cart, error: "Stok produk habis." };
  }

  const existing = cart.items.find((item) => item.productId === input.productId);
  const qty = clampQty(input.qty ?? 1, input.stock);

  if (existing) {
    const items = cart.items.map((item) =>
      item.productId === input.productId
        ? {
            ...item,
            price: input.price,
            stock: input.stock,
            qty: clampQty(item.qty + qty, input.stock),
          }
        : item,
    );

    return { cart: withItems(cart, items) };
  }

  if (cart.items.length >= MAX_CART_ITEMS) {
    return {
      cart,
      error: `Maksimal ${MAX_CART_ITEMS} produk berbeda dalam satu checkout.`,
    };
  }

  const storeIds = new Set(cart.items.map((item) => item.storeId));

  if (!storeIds.has(input.storeId) && storeIds.size >= MAX_CART_STORES) {
    return {
      cart,
      error: `Maksimal ${MAX_CART_STORES} toko dalam satu checkout.`,
    };
  }

  const item: CartItem = {
    ...input,
    qty,
    addedAt: new Date().toISOString(),
  };

  return { cart: withItems(cart, [...cart.items, item]) };
}

export function updateQty(cart: CartState, productId: string, qty: number): CartMutation {
  const item = cart.items.find((entry) => entry.productId === productId);

  if (!item) {
    return { cart };
  }

  if (qty <= 0) {
    return { cart: removeItem(cart, productId).cart };
  }

  if (item.stock <= 0) {
    return { cart: removeItem(cart, productId).cart };
  }

  const items = cart.items.map((entry) =>
    entry.productId === productId ? { ...entry, qty: clampQty(qty, entry.stock) } : entry,
  );

  return { cart: withItems(cart, items) };
}

export function removeItem(cart: CartState, productId: string): CartMutation {
  return {
    cart: withItems(
      cart,
      cart.items.filter((item) => item.productId !== productId),
    ),
  };
}

export function clearCart(cart: CartState): CartMutation {
  return { cart: withItems(cart, []) };
}

export function cartCount(cart: CartState): number {
  return cart.items.reduce((total, item) => total + item.qty, 0);
}

export function cartSubtotal(cart: CartState): number {
  return cart.items.reduce((total, item) => total + item.price * item.qty, 0);
}

export function groupByStore(cart: CartState): CartStoreGroup[] {
  const groups = new Map<string, CartStoreGroup>();

  for (const item of cart.items) {
    const group = groups.get(item.storeId) ?? {
      storeId: item.storeId,
      storeSlug: item.storeSlug,
      storeName: item.storeName,
      items: [],
      subtotal: 0,
    };

    group.items.push(item);
    group.subtotal += item.price * item.qty;
    groups.set(item.storeId, group);
  }

  return [...groups.values()];
}
