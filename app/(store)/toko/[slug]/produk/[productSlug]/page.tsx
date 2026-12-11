import { ArrowLeft, MessageCircle, Package, Store as StoreIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductBuyBox } from "@/components/store/product-buy-box";
import { ProductGallery } from "@/components/store/product-gallery";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { productToCartItem } from "@/lib/cart/product";
import { formatIDR } from "@/lib/format";
import { getPublicProduct } from "@/lib/repositories/products";

export const revalidate = 60;

type PageParams = Promise<{ slug: string; productSlug: string }>;

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { slug, productSlug } = await params;
  const product = await getPublicProduct(slug, productSlug);

  if (!product) {
    return { title: "Produk tidak ditemukan" };
  }

  return {
    title: product.name,
    description:
      product.description ??
      `Beli ${product.name} dari ${product.stores?.name ?? "toko"} di Mini E-Commerce.`,
  };
}

export default async function ProductDetailPage({ params }: { params: PageParams }) {
  const { slug, productSlug } = await params;
  const product = await getPublicProduct(slug, productSlug);

  if (!product) {
    notFound();
  }

  const store = product.stores;
  const item = productToCartItem(product);
  const images = [...(product.product_images ?? [])].sort((a, b) => {
    if (a.is_primary !== b.is_primary) {
      return a.is_primary ? -1 : 1;
    }

    return a.sort_order - b.sort_order;
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <nav className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link href="/produk" className="hover:text-foreground">
          Katalog
        </Link>
        <span aria-hidden="true">/</span>
        {store ? (
          <>
            <Link href={`/toko/${store.slug}`} className="hover:text-foreground">
              {store.name}
            </Link>
            <span aria-hidden="true">/</span>
          </>
        ) : null}
        <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="mt-5 grid gap-8 lg:grid-cols-2">
        <ProductGallery
          images={images.map((image) => ({
            url: image.url,
            altText: image.alt_text,
          }))}
          productName={product.name}
        />

        <div className="space-y-5">
          {store ? (
            <Link
              href={`/toko/${store.slug}`}
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              <StoreIcon className="size-4" aria-hidden="true" />
              {store.name}
            </Link>
          ) : null}

          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{product.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <p className="text-2xl font-semibold">{formatIDR(product.price)}</p>
              {product.compare_at_price ? (
                <p className="text-sm text-muted-foreground line-through">
                  {formatIDR(product.compare_at_price)}
                </p>
              ) : null}
              {product.stock > 0 ? (
                <Badge variant="secondary">Stok {product.stock}</Badge>
              ) : (
                <Badge variant="destructive">Stok habis</Badge>
              )}
            </div>
          </div>

          <ProductBuyBox item={item} />

          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Package className="size-4" aria-hidden="true" />
              Berat {product.weight_grams} g
            </span>
            {product.is_featured ? <Badge variant="outline">Produk unggulan</Badge> : null}
          </div>

          {product.description ? (
            <div className="space-y-2">
              <h2 className="font-medium">Deskripsi</h2>
              <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                {product.description}
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {store ? (
        <Card className="mt-10">
          <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted">
                <StoreIcon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <Link href={`/toko/${store.slug}`} className="font-medium hover:underline">
                  {store.name}
                </Link>
                <p className="mt-1 text-sm text-muted-foreground">
                  {[store.origin_city, store.origin_province].filter(Boolean).join(", ") ||
                    "Lokasi toko belum diatur"}
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="gap-2">
              <a href={`https://wa.me/${store.whatsapp_number}`} target="_blank" rel="noreferrer">
                <MessageCircle className="size-4" aria-hidden="true" />
                Tanya penjual
              </a>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <Button asChild variant="ghost" size="sm" className="mt-4 gap-2">
        <Link href="/produk">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke katalog
        </Link>
      </Button>
    </div>
  );
}
