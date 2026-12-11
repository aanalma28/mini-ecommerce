import { ArrowRight, PackageSearch, Store as StoreIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ProductCard } from "@/components/store/product-card";
import { StoreCard } from "@/components/store/store-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { listPublicProducts, listFeaturedProducts } from "@/lib/repositories/products";
import { listPublicStores } from "@/lib/repositories/stores";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Marketplace",
  description:
    "Belanja dari banyak toko dalam satu keranjang. Tanpa akun, checkout langsung ke WhatsApp penjual.",
};

export default async function HomePage() {
  const [stores, featured, newest] = await Promise.all([
    listPublicStores({ perPage: 8 }),
    listFeaturedProducts(8),
    listPublicProducts({ perPage: 12 }),
  ]);
  const products = featured.length > 0 ? featured : newest.items;

  return (
    <>
      <section className="border-b bg-gradient-to-b from-muted/60 via-background to-background">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8">
          <div>
            <Badge variant="secondary">Marketplace multi-toko</Badge>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Belanja dari banyak toko, satu keranjang.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Temukan produk dari penjual lokal, simpan keranjang tanpa akun, lalu checkout langsung
              ke WhatsApp masing-masing toko.
            </p>

            <form action="/produk" className="mt-8 flex max-w-xl gap-2">
              <Input
                name="q"
                placeholder="Cari produk atau toko…"
                aria-label="Cari produk"
                className="h-11"
              />
              <Button type="submit" size="lg" className="gap-2">
                Cari
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href="/produk">Jelajahi katalog</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/daftar-penjual">Buka toko</Link>
              </Button>
            </div>
          </div>

          <Card className="shadow-sm">
            <CardContent className="space-y-4 pt-6">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <StoreIcon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-medium">{stores.total} toko aktif</p>
                  <p className="text-sm text-muted-foreground">
                    Produk dari penjual yang sudah terverifikasi.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-sm">
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground">Akun</p>
                  <p className="mt-1 font-medium">Tanpa daftar</p>
                </div>
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground">Keranjang</p>
                  <p className="mt-1 font-medium">Tersimpan</p>
                </div>
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground">Checkout</p>
                  <p className="mt-1 font-medium">WhatsApp</p>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Satu checkout dapat berisi produk dari beberapa toko. Ongkir dan pesan WhatsApp
                dipisahkan otomatis per toko.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      <section
        id="toko"
        className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Toko</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Penjual di marketplace
            </h2>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/produk">Lihat semua produk</Link>
          </Button>
        </div>

        {stores.items.length === 0 ? (
          <Card className="mt-6">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <StoreIcon className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="font-medium">Belum ada toko aktif</p>
              <p className="max-w-md text-sm text-muted-foreground">
                Jadilah penjual pertama. Daftarkan toko Anda dan tunggu persetujuan superadmin.
              </p>
              <Button asChild>
                <Link href="/daftar-penjual">Daftar penjual</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stores.items.map((store) => (
              <StoreCard key={store.id} store={store} />
            ))}
          </div>
        )}
      </section>

      <section id="katalog" className="border-y bg-muted/30">
        <div className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Katalog</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
                Produk pilihan
              </h2>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/produk">Semua produk</Link>
            </Button>
          </div>

          {products.length === 0 ? (
            <Card className="mt-6">
              <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
                <PackageSearch className="size-8 text-muted-foreground" aria-hidden="true" />
                <p className="font-medium">Belum ada produk</p>
                <p className="max-w-md text-sm text-muted-foreground">
                  Produk dari penjual akan muncul di sini setelah toko aktif.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <Card>
          <CardContent className="flex flex-col items-start justify-between gap-4 px-6 py-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-medium">Punya produk untuk dijual?</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Buka toko, kelola produk, dan terima pesanan lewat WhatsApp.
              </p>
            </div>
            <Button asChild className="gap-2">
              <Link href="/daftar-penjual">
                Daftar sebagai penjual
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </>
  );
}
