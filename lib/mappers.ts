import type {
  CartInsightDto,
  OrderSummaryDto,
  ProductDetailDto,
  ProductImageDto,
  ProductListItemDto,
  StoreDto,
} from "@/types/dto";
import type {
  CartInsightRow,
  OrderWithItems,
  ProductImage,
  ProductWithImages,
  PublicProduct,
  Store,
} from "@/types/domain";

function sortImages(images: ProductImage[]): ProductImage[] {
  return [...images].sort((a, b) => {
    if (a.is_primary !== b.is_primary) {
      return a.is_primary ? -1 : 1;
    }

    return a.sort_order - b.sort_order;
  });
}

export function toStoreDto(store: Store): StoreDto {
  return {
    id: store.id,
    name: store.name,
    slug: store.slug,
    tagline: store.tagline,
    description: store.description,
    logoUrl: store.logo_url,
    whatsappNumber: store.whatsapp_number,
    originCity: store.origin_city,
    originProvince: store.origin_province,
    originPostalCode: store.origin_postal_code,
    status: store.status,
  };
}

function resolveStore(product: PublicProduct | ProductWithImages) {
  const store = "stores" in product ? product.stores : null;

  return {
    id: store?.id ?? product.store_id,
    name: store?.name ?? "",
    slug: store?.slug ?? "",
  };
}

export function toProductListItemDto(
  product: PublicProduct | ProductWithImages,
): ProductListItemDto {
  const images = sortImages(product.product_images ?? []);
  const primary = images[0] ?? null;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    compareAtPrice: product.compare_at_price,
    stock: product.stock,
    status: product.status,
    imageUrl: primary?.url ?? null,
    store: resolveStore(product),
  };
}

export function toProductDetailDto(product: PublicProduct | ProductWithImages): ProductDetailDto {
  const images = sortImages(product.product_images ?? []).map<ProductImageDto>((image) => ({
    url: image.url,
    altText: image.alt_text,
    isPrimary: image.is_primary,
  }));

  return {
    ...toProductListItemDto(product),
    description: product.description,
    weightGrams: product.weight_grams,
    isFeatured: product.is_featured,
    categoryId: product.category_id,
    images,
  };
}

export function toOrderSummaryDto(order: OrderWithItems): OrderSummaryDto {
  return {
    id: order.id,
    orderNumber: order.order_number,
    status: order.status,
    total: order.total,
    itemCount: order.order_items.reduce((total, item) => total + item.quantity, 0),
    customerName: order.customer_name,
    createdAt: order.created_at,
  };
}

export function toCartInsightDto(row: CartInsightRow): CartInsightDto {
  return {
    productId: row.product_id ?? "",
    name: row.name ?? "",
    slug: row.slug ?? "",
    adds7d: row.adds_7d ?? 0,
    uniqueSessions7d: row.unique_sessions_7d ?? 0,
    lastAddedAt: row.last_added_at,
  };
}
