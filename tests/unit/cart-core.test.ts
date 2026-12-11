import { describe, expect, it } from "vitest";

import {
  addItem,
  cartCount,
  cartSubtotal,
  emptyCart,
  groupByStore,
  parseCart,
  removeItem,
  updateQty,
} from "@/lib/cart/core";
import type { CartItemInput } from "@/lib/cart/types";

function makeItem(index: number, storeIndex = 0): CartItemInput {
  return {
    productId: `product-${storeIndex}-${index}`,
    storeId: `store-${storeIndex}`,
    storeSlug: `store-${storeIndex}`,
    storeName: `Store ${storeIndex}`,
    slug: `produk-${storeIndex}-${index}`,
    name: `Produk ${storeIndex}-${index}`,
    price: 10_000,
    imageUrl: null,
    stock: 10,
    qty: 1,
  };
}

describe("cart core", () => {
  it("mengabaikan data lama atau rusak", () => {
    expect(parseCart(null).items).toHaveLength(0);
    expect(parseCart({ version: 1, items: [makeItem(1)] }).items).toHaveLength(0);
    expect(parseCart({ version: 2, items: "rusak" }).items).toHaveLength(0);
  });

  it("menambahkan item baru dan menggabungkan qty produk yang sama", () => {
    const first = addItem(emptyCart(), makeItem(1));
    const second = addItem(first.cart, makeItem(1));

    expect(first.error).toBeUndefined();
    expect(second.cart.items).toHaveLength(1);
    expect(second.cart.items[0]?.qty).toBe(2);
    expect(cartCount(second.cart)).toBe(2);
  });

  it("membatasi qty sesuai stok dan maksimum 99", () => {
    const result = addItem(emptyCart(), {
      ...makeItem(1),
      stock: 3,
      qty: 10,
    });

    expect(result.cart.items[0]?.qty).toBe(3);

    const updated = updateQty(result.cart, makeItem(1).productId, 50);
    expect(updated.cart.items[0]?.qty).toBe(3);
  });

  it("menolak produk stok habis", () => {
    const result = addItem(emptyCart(), { ...makeItem(1), stock: 0 });

    expect(result.error).toBeTruthy();
    expect(result.cart.items).toHaveLength(0);
  });

  it("membatasi maksimal 5 toko", () => {
    let cart = emptyCart();

    for (let store = 0; store < 5; store += 1) {
      cart = addItem(cart, makeItem(0, store)).cart;
    }

    const rejected = addItem(cart, makeItem(0, 5));
    expect(rejected.error).toContain("5 toko");
    expect(rejected.cart.items).toHaveLength(5);
  });

  it("membatasi maksimal 20 produk berbeda", () => {
    let cart = emptyCart();

    for (let store = 0; store < 5; store += 1) {
      for (let index = 0; index < 4; index += 1) {
        cart = addItem(cart, makeItem(index, store)).cart;
      }
    }

    expect(cart.items).toHaveLength(20);
    const rejected = addItem(cart, makeItem(4, 0));
    expect(rejected.error).toContain("20 produk");
  });

  it("mengelompokkan per toko dan menghitung subtotal", () => {
    let cart = addItem(emptyCart(), makeItem(0, 0)).cart;
    cart = addItem(cart, makeItem(1, 0)).cart;
    cart = addItem(cart, makeItem(0, 1)).cart;

    const groups = groupByStore(cart);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.items).toHaveLength(2);
    expect(groups[0]?.subtotal).toBe(20_000);
    expect(cartSubtotal(cart)).toBe(30_000);
  });

  it("menghapus item dan menghapus qty nol", () => {
    const cart = addItem(emptyCart(), makeItem(1)).cart;
    const removed = removeItem(cart, makeItem(1).productId);
    expect(removed.cart.items).toHaveLength(0);

    const restored = addItem(emptyCart(), makeItem(1)).cart;
    const zero = updateQty(restored, makeItem(1).productId, 0);
    expect(zero.cart.items).toHaveLength(0);
  });
});
