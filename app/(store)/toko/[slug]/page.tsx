import { ArrowLeft, MapPin, MessageCircle, Store as StoreIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { listCategories } from "@/lib/repositories/categories";
import { listPublicProducts } from "@/lib/repositories/products";
import { getPublicStoreBySlug } from "@/lib/repositories/stores";

export const dynamic = "force-dynamic";

type PageParams = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { slug } = await params;
  const store = await getPublicStoreBySlug(slug);

  if (!store) {
    return { title: "Toko tidak ditemukan" };
  }

  return {
    title: store.name,
    description:
      store.tagline ?? store.description ?? `Belanja produk dari ${store.name} di Mini E-Commerce.`,
  };
}

export default async function StorePage({
  params,
  searchParams,
}: {
  params: PageParams;
  searchParams: Promise<{
    q?: string;
    category?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const { slug } = await params;
  const store = await getPublicStoreBySlug(slug);

  if (!store) {
    notFound();
  }

  const storeSlug = store.slug;

  const query = await searchParams;
  const q = typeof query.q === "string" ? query.q : undefined;
  const categoryId = typeof query.category === "string" ? query.category : undefined;
  const sort = query.sort === "price_asc" || query.sort === "price_desc" ? query.sort : "newest";
  const page = Math.max(1, Number(query.page ?? 1) || 1);

  const [products, categories] = await Promise.all([
    listPublicProducts({
      storeId: store.id,
      q,
      categoryId,
      sort,
      page,
      perPage: 12,
    }),
    listCategories(),
  ]);

  const totalPages = Math.max(1, Math.ceil(products.total / products.perPage));

  function pageHref(nextPage: number): string {
    const search = new URLSearchParams();

    if (q) search.set("q", q);
    if (categoryId) search.set("category", categoryId);
    if (sort !== "newest") search.set("sort", sort);
    search.set("page", String(nextPage));

    return `/toko/${storeSlug}?${search.toString()}`;
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Button asChild variant="ghost" size="sm" className="gap-2">
        <Link href="/produk">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Katalog
        </Link>
      </Button>

      <Card className="mt-4">
        <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-start">
          {store.logo_url ? (
            <span className="relative size-16 shrink-0 overflow-hidden rounded-2xl">
              <Image
                src={store.logo_url}
                alt={`Logo ${store.name}`}
                fill
                sizes="64px"
                className="object-cover"
              />
            </span>
          ) : (
            <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-muted">
              <StoreIcon className="size-7" aria-hidden="true" />
            </span>
          )}

          <div className="min-w-0 flex-1 space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{store.name}</h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {store.tagline ?? store.description ?? "Toko di Mini E-Commerce."}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {store.origin_city || store.origin_province ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3" aria-hidden="true" />
                  {[store.origin_city, store.origin_province].filter(Boolean).join(", ")}
                </span>
              ) : null}
              <span>WhatsApp {store.whatsapp_number}</span>
            </div>
          </div>

          <Button asChild variant="outline" className="gap-2">
            <a href={`https://wa.me/${store.whatsapp_number}`} target="_blank" rel="noreferrer">
              <MessageCircle className="size-4" aria-hidden="true" />
              Hubungi toko
            </a>
          </Button>
        </CardContent>
      </Card>

      <form
        action={`/toko/${store.slug}`}
        method="get"
        className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Input
          name="q"
          placeholder="Cari di toko ini…"
          defaultValue={q}
          aria-label="Cari produk di toko"
          className="lg:col-span-2"
        />
        <select
          name="category"
          defaultValue={categoryId ?? ""}
          aria-label="Filter kategori"
          className="h-9 rounded-lg border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <option value="">Semua kategori</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            name="sort"
            defaultValue={sort}
            aria-label="Urutan"
            className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <option value="newest">Terbaru</option>
            <option value="price_asc">Harga terendah</option>
            <option value="price_desc">Harga tertinggi</option>
          </select>
          <Button type="submit" variant="outline">
            Terapkan
          </Button>
        </div>
      </form>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{products.total} produk</p>
      </div>

      {products.items.length === 0 ? (
        <Card className="mt-4">
          <CardContent className="px-6 py-12 text-center">
            <p className="font-medium">Belum ada produk</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Coba hapus filter atau kembali lagi nanti.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <div className="mt-8 flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Halaman {products.page} dari {totalPages}
          </p>
          <div className="flex gap-2">
            {products.page > 1 ? (
              <Button asChild variant="outline" size="sm">
                <Link href={pageHref(products.page - 1)}>Sebelumnya</Link>
              </Button>
            ) : null}
            {products.page < totalPages ? (
              <Button asChild variant="outline" size="sm">
                <Link href={pageHref(products.page + 1)}>Berikutnya</Link>
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
