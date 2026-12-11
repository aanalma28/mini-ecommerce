import type { Metadata } from "next";
import Link from "next/link";

import { ProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { listCategories } from "@/lib/repositories/categories";
import { listPublicProducts } from "@/lib/repositories/products";
import { listPublicStores } from "@/lib/repositories/stores";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog Produk",
  description: "Cari produk dari seluruh toko di Mini E-Commerce.",
};

type Sort = "newest" | "price_asc" | "price_desc";

function parseSort(value: string | string[] | undefined): Sort {
  return value === "price_asc" || value === "price_desc" ? value : "newest";
}

export default async function ProductSearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    store?: string;
    category?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const storeSlug = typeof params.store === "string" ? params.store : undefined;
  const categoryId = typeof params.category === "string" ? params.category : undefined;
  const sort = parseSort(params.sort);
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const [products, stores, categories] = await Promise.all([
    listPublicProducts({
      q,
      storeSlug,
      categoryId,
      sort,
      page,
      perPage: 12,
    }),
    listPublicStores({ perPage: 100 }),
    listCategories(),
  ]);

  const totalPages = Math.max(1, Math.ceil(products.total / products.perPage));

  function pageHref(nextPage: number): string {
    const query = new URLSearchParams();

    if (q) query.set("q", q);
    if (storeSlug) query.set("store", storeSlug);
    if (categoryId) query.set("category", categoryId);
    if (sort !== "newest") query.set("sort", sort);
    query.set("page", String(nextPage));

    return `/produk?${query.toString()}`;
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-sm font-medium text-muted-foreground">Katalog</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          {q ? `Hasil untuk “${q}”` : "Semua produk"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {products.total} produk dari {stores.total} toko aktif.
        </p>
      </div>

      <Card className="mt-6">
        <CardContent className="pt-4">
          <form action="/produk" method="get" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            <Input
              name="q"
              placeholder="Cari produk…"
              defaultValue={q}
              aria-label="Cari produk"
              className="lg:col-span-2"
            />
            <select
              name="store"
              defaultValue={storeSlug ?? ""}
              aria-label="Filter toko"
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <option value="">Semua toko</option>
              {stores.items.map((store) => (
                <option key={store.id} value={store.slug}>
                  {store.name}
                </option>
              ))}
            </select>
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
        </CardContent>
      </Card>

      {products.items.length === 0 ? (
        <Card className="mt-6">
          <CardContent className="px-6 py-12 text-center">
            <p className="font-medium">Produk tidak ditemukan</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Coba kata kunci lain atau hapus filter.
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link href="/produk">Reset filter</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
