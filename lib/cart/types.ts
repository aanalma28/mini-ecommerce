export const CART_VERSION = 2;
export const MAX_CART_STORES = 5;
export const MAX_CART_ITEMS = 20;
export const MAX_ITEM_QTY = 99;

export type CartItem = {
  productId: string;
  storeId: string;
  storeSlug: string;
  storeName: string;
  slug: string;
  name: string;
  price: number;
  imageUrl: string | null;
  stock: number;
  qty: number;
  addedAt: string;
};

export type CartItemInput = Omit<CartItem, "qty" | "addedAt"> & {
  qty?: number;
};

export type CartState = {
  version: number;
  items: CartItem[];
  updatedAt: string;
};

export type CartMutation = {
  cart: CartState;
  error?: string;
};

export type CartStoreGroup = {
  storeId: string;
  storeSlug: string;
  storeName: string;
  items: CartItem[];
  subtotal: number;
};
