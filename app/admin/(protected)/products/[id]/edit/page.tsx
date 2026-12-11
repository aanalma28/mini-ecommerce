import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductForm, type ProductFormInitial } from "@/components/admin/product-form";
import {
  ProductImagesManager,
  type ProductImageItem,
} from "@/components/admin/product-images-manager";
import { Button } from "@/components/ui/button";
import { requireSeller } from "@/lib/auth/context";
import { listCategories } from "@/lib/repositories/categories";
import { getProductForStore } from "@/lib/repositories/products";

export const metadata: Metadata = {
  title: "Edit Produk",
  robots: { index: false, follow: false },
};

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ imageError?: string }>;
}) {
  const { store } = await requireSeller();
  const { id } = await params;
  const query = await searchParams;
  const product = await getProductForStore(id, store.id);

  if (!product) {
    notFound();
  }

  const categories = await listCategories();

  const initial: ProductFormInitial = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    categoryId: product.category_id,
    description: product.description,
    price: product.price,
    compareAtPrice: product.compare_at_price,
    stock: product.stock,
    weightGrams: product.weight_grams,
    status: product.status,
    isFeatured: product.is_featured,
  };

  const images: ProductImageItem[] = [...product.product_images]
    .sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    })
    .map((image) => ({
      id: image.id,
      url: image.url,
      altText: image.alt_text,
      isPrimary: image.is_primary,
    }));

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Button asChild variant="ghost" size="icon-sm">
          <Link href="/admin/products" aria-label="Kembali ke daftar produk">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <p className="text-sm text-muted-foreground">Katalog</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Edit produk</h1>
          <p className="mt-1 text-sm text-muted-foreground">{product.name}</p>
        </div>
      </div>

      <ProductForm
        mode="edit"
        initial={initial}
        categories={categories.map((category) => ({
          id: category.id,
          name: category.name,
        }))}
      />

      <ProductImagesManager
        productId={product.id}
        images={images}
        imageError={query.imageError === "1"}
      />
    </div>
  );
}
