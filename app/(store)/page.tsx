import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Beranda",
  description:
    "Belanja tanpa akun, keranjang tersimpan otomatis, dan checkout tiga langkah yang langsung terhubung ke WhatsApp toko.",
};

const features = [
  {
    icon: ShoppingBag,
    title: "Keranjang yang tidak hilang",
    description:
      "Produk tersimpan di perangkatmu, tetap ada saat halaman di-refresh atau dibuka kembali.",
  },
  {
    icon: MapPin,
    title: "Alamat otomatis",
    description:
      "Cukup masukkan kode pos, kelurahan hingga provinsi terisi otomatis. Kamu tinggal lengkapi jalan.",
  },
  {
    icon: MessageCircle,
    title: "Checkout ke WhatsApp",
    description:
      "Pesanan dirangkum rapi dan dikirim langsung ke WhatsApp toko, lengkap dengan ongkir.",
  },
] as const;

const steps = [
  {
    title: "Pilih produk",
    description: "Jelajahi katalog dan tambahkan produk ke keranjang.",
  },
  {
    title: "Isi data singkat",
    description: "Nama, email, nomor HP, lalu alamat lewat kode pos.",
  },
  {
    title: "Kirim pesanan",
    description: "Periksa ringkasan, lalu lanjutkan ke WhatsApp toko.",
  },
] as const;

export default function HomePage() {
  return (
    <>
      <section className="border-b bg-gradient-to-b from-muted/60 via-background to-background">
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-8">
          <div>
            <Badge variant="secondary" className="gap-1.5">
              <Sparkles className="size-3" aria-hidden="true" />
              Tanpa akun, tanpa ribet
            </Badge>

            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Belanja cepat, langsung sampai ke WhatsApp.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Tambahkan beberapa produk ke keranjang, isi data singkat, dan kirim pesanan dalam tiga
              langkah. Tidak perlu membuat akun.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="gap-2">
                <Link href="#katalog">
                  Lihat katalog
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="#cara-kerja">Cara kerja</Link>
              </Button>
            </div>

            <dl className="mt-10 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-muted-foreground">Checkout</dt>
                <dd className="mt-1 font-medium">3 langkah singkat</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Keranjang</dt>
                <dd className="mt-1 font-medium">Tersimpan otomatis</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Pesanan</dt>
                <dd className="mt-1 font-medium">Langsung ke toko</dd>
              </div>
            </dl>
          </div>

          <Card className="mx-auto w-full max-w-md shadow-sm">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardTitle>Ringkasan pesanan</CardTitle>
                  <CardDescription>Contoh alur checkout</CardDescription>
                </div>
                <Badge variant="outline">Langkah 2 dari 3</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div className="h-full w-2/3 rounded-full bg-primary" />
              </div>

              <ul className="space-y-3 text-sm">
                {["Identitas pembeli", "Alamat dan ongkir", "Periksa dan kirim"].map(
                  (label, index) => {
                    const isDone = index < 1;
                    const isActive = index === 1;

                    return (
                      <li key={label} className="flex items-center gap-3 rounded-lg border p-3">
                        <span
                          className={
                            isDone || isActive
                              ? "flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                              : "flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
                          }
                        >
                          {isDone ? (
                            <CheckCircle2 className="size-4" aria-hidden="true" />
                          ) : (
                            index + 1
                          )}
                        </span>
                        <span className="font-medium">{label}</span>
                        {isActive ? (
                          <Badge variant="secondary" className="ml-auto">
                            Sekarang
                          </Badge>
                        ) : null}
                      </li>
                    );
                  },
                )}
              </ul>

              <div className="flex items-start gap-2 rounded-lg bg-muted/40 p-3 text-xs leading-relaxed">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <p className="text-muted-foreground">
                  Data checkout hanya dipakai untuk memproses pesanan dan dikirim ke WhatsApp toko.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section
        id="katalog"
        className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Katalog</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Produk pilihan toko
            </h2>
          </div>
          <p className="max-w-md text-sm text-muted-foreground">
            Katalog produk akan tampil di sini. Sementara itu, kamu bisa melihat alur belanja dan
            fitur yang tersedia.
          </p>
        </div>

        <Card className="mt-8">
          <CardContent className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-muted">
              <ShoppingBag className="size-6" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-lg font-medium">Katalog sedang disiapkan</p>
              <p className="mx-auto max-w-md text-sm text-muted-foreground">
                Produk pertama akan segera hadir. Sementara ini, kamu tetap bisa mempelajari cara
                belanja di toko ini.
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="#cara-kerja">Lihat cara kerja</Link>
            </Button>
          </CardContent>
        </Card>
      </section>

      <section className="border-y bg-muted/30">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-muted-foreground">Kenapa belanja di sini?</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              Dirancang agar tidak merepotkan
            </h2>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {features.map((feature) => (
              <Card key={feature.title}>
                <CardHeader>
                  <span className="mb-2 flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <feature.icon className="size-5" aria-hidden="true" />
                  </span>
                  <CardTitle>{feature.title}</CardTitle>
                  <CardDescription className="leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section
        id="cara-kerja"
        className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-muted-foreground">Cara kerja</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Tiga langkah, pesanan terkirim
          </h2>
        </div>

        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="rounded-xl border bg-background p-6">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {index + 1}
              </span>
              <h3 className="mt-4 font-medium">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </li>
          ))}
        </ol>

        <Card className="mt-10">
          <CardContent className="flex flex-col items-start justify-between gap-4 px-6 py-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-medium">Siap mulai belanja?</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Keranjangmu akan tersimpan otomatis di perangkat ini.
              </p>
            </div>
            <Button asChild className="gap-2">
              <Link href="/cart">
                Buka keranjang
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </>
  );
}
