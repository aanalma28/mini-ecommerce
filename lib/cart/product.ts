import type { CartItemInput } from "./types";

import type { PublicProduct } from "@/types/domain";

export function productToCartItem(product: PublicProduct): CartItemInput | null {
  if (!product.stores) {
    return null;
  }

  const images = [...(product.product_images ?? [])].sort((a, b) => {
    if (a.is_primary !== b.is_primary) {
      return a.is_primary ? -1 : 1;
    }

    return a.sort_order - b.sort_order;
  });

  return {
    productId: product.id,
    storeId: product.stores.id,
    storeSlug: product.stores.slug,
    storeName: product.stores.name,
    slug: product.slug,
    name: product.name,
    price: product.price,
    imageUrl: images[0]?.url ?? null,
    stock: product.stock,
    qty: 1,
  };
}
