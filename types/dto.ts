import type { OrderStatus, ProductStatus, StoreStatus } from "./domain";

export type StoreDto = {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  logoUrl: string | null;
  whatsappNumber: string;
  originCity: string | null;
  originProvince: string | null;
  originPostalCode: string | null;
  status: StoreStatus;
};

export type ProductStoreDto = {
  id: string;
  name: string;
  slug: string;
};

export type ProductImageDto = {
  url: string;
  altText: string | null;
  isPrimary: boolean;
};

export type ProductListItemDto = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  status: ProductStatus;
  imageUrl: string | null;
  store: ProductStoreDto;
};

export type ProductDetailDto = ProductListItemDto & {
  description: string | null;
  weightGrams: number;
  isFeatured: boolean;
  categoryId: string | null;
  images: ProductImageDto[];
};

export type OrderSummaryDto = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  total: number;
  itemCount: number;
  customerName: string;
  createdAt: string;
};

export type CartInsightDto = {
  productId: string;
  name: string;
  slug: string;
  adds7d: number;
  uniqueSessions7d: number;
  lastAddedAt: string | null;
};
