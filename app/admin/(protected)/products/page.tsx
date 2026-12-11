import { ImageIcon, Plus } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { requireSeller } from "@/lib/auth/context";
import { formatIDR } from "@/lib/format";
import { listProductsByStore } from "@/lib/repositories/products";
import type { ProductStatus } from "@/types/domain";

export const metadata: Metadata = {
  title: "Produk",
  robots: { index: false, follow: false },
};

const statusLabel: Record<ProductStatus, string> = {
  active: "Aktif",
  draft: "Draft",
  archived: "Arsip",
};

const statusVariant: Record<ProductStatus, "default" | "secondary" | "outline"> = {
  active: "default",
  draft: "secondary",
  archived: "outline",
};

function parseStatus(value: string | string[] | undefined): ProductStatus | undefined {
  return value === "active" || value === "draft" || value === "archived" ? value : undefined;
}

export default async function SellerProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const { store } = await requireSeller();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : undefined;
  const status = parseStatus(params.status);
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const products = await listProductsByStore(store.id, {
    q,
    status,
    page,
    perPage: 12,
  });
  const totalPages = Math.max(1, Math.ceil(products.total / products.perPage));

  function pageHref(nextPage: number): string {
    const query = new URLSearchParams();

    if (q) query.set("q", q);
    if (status) query.set("status", status);
    query.set("page", String(nextPage));

    return `/admin/products?${query.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Katalog</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Produk</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {products.total} produk di toko {store.name}.
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link href="/admin/products/new">
            <Plus className="size-4" aria-hidden="true" />
            Tambah produk
          </Link>
        </Button>
      </div>

      <Card>
        <CardContent className="pt-4">
          <form action="/admin/products" method="get" className="flex flex-col gap-2 sm:flex-row">
            <Input
              name="q"
              placeholder="Cari nama atau SKU…"
              defaultValue={q}
              aria-label="Cari produk"
            />
            <select
              name="status"
              defaultValue={status ?? ""}
              aria-label="Filter status"
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:w-40"
            >
              <option value="">Semua status</option>
              <option value="active">Aktif</option>
              <option value="draft">Draft</option>
              <option value="archived">Arsip</option>
            </select>
            <Button type="submit" variant="outline">
              Terapkan
            </Button>
          </form>
        </CardContent>
      </Card>

      {products.items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-muted">
              <ImageIcon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-medium">Belum ada produk</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Tambahkan produk pertama untuk mulai berjualan.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/admin/products/new">Tambah produk</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.items.map((product) => {
            const image =
              product.product_images.find((item) => item.is_primary) ?? product.product_images[0];
            const lowStock = product.stock <= store.low_stock_threshold;

            return (
              <li key={product.id}>
                <Card className="h-full overflow-hidden">
                  <div className="relative aspect-[4/3] w-full bg-muted">
                    {image ? (
                      <Image
                        src={image.url}
                        alt={image.alt_text ?? product.name}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-muted-foreground">
                        <ImageIcon className="size-8" aria-hidden="true" />
                      </div>
                    )}
                    <div className="absolute top-2 left-2 flex gap-1">
                      <Badge variant={statusVariant[product.status]}>
                        {statusLabel[product.status]}
                      </Badge>
                      {lowStock ? <Badge variant="destructive">Stok rendah</Badge> : null}
                    </div>
                  </div>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="line-clamp-2 font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">/{product.slug}</p>
                    </div>
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <p className="font-semibold">{formatIDR(product.price)}</p>
                        <p className="text-xs text-muted-foreground">
                          Stok {product.stock} · {product.weight_grams} g
                        </p>
                      </div>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/admin/products/${product.id}/edit`}>Edit</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3">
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
