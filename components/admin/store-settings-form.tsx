"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Store as StoreIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type StoreSettingsInitial = {
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  logoUrl: string | null;
  whatsappNumber: string;
  originAddress: string | null;
  originPostalCode: string | null;
  originCity: string | null;
  originCityId: string | null;
  originProvince: string | null;
  lowStockThreshold: number;
};

export function StoreSettingsForm({ initial }: { initial: StoreSettingsInitial }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(initial.logoUrl);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const objectUrl = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);

  function update<K extends keyof StoreSettingsInitial>(key: K, value: StoreSettingsInitial[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleLogo(file: File | null) {
    if (file && file.size > 2 * 1024 * 1024) {
      setError("Ukuran logo maksimal 2 MB.");
      return;
    }

    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null;
    }

    setLogoFile(file);

    if (file) {
      const url = URL.createObjectURL(file);
      objectUrl.current = url;
      setLogoPreview(url);
    } else {
      setLogoPreview(form.logoUrl);
    }
  }

  async function uploadLogo(file: File): Promise<string | null> {
    const data = new FormData();
    data.append("file", file);
    const response = await fetch("/api/seller/settings/logo", {
      method: "POST",
      body: data,
    });
    const body = (await response.json().catch(() => null)) as {
      url?: string | null;
      error?: { message?: string };
    } | null;

    if (!response.ok) {
      setError(body?.error?.message ?? "Gagal mengunggah logo.");
      return null;
    }

    return body?.url ?? null;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);

    try {
      let logoUrl = form.logoUrl;

      if (logoFile) {
        logoUrl = await uploadLogo(logoFile);

        if (!logoUrl) {
          return;
        }
      }

      const response = await fetch("/api/seller/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          slug: form.slug,
          tagline: form.tagline || undefined,
          description: form.description || undefined,
          logoUrl: logoUrl || undefined,
          whatsappNumber: form.whatsappNumber,
          originAddress: form.originAddress || undefined,
          originPostalCode: form.originPostalCode || undefined,
          originCity: form.originCity || undefined,
          originCityId: form.originCityId || undefined,
          originProvince: form.originProvince || undefined,
          lowStockThreshold: form.lowStockThreshold,
        }),
      });
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        setError(body?.error?.message ?? "Gagal menyimpan pengaturan toko.");
        return;
      }

      setForm((current) => ({ ...current, logoUrl }));
      setLogoFile(null);
      setSaved(true);
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Profil toko</CardTitle>
          <CardDescription>Nama, logo, dan deskripsi yang tampil di storefront.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="logo">Logo toko</Label>
            <div className="flex items-center gap-4">
              <span className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                {logoPreview ? (
                  <Image
                    src={logoPreview}
                    alt="Logo toko"
                    fill
                    sizes="80px"
                    className="object-cover"
                    unoptimized={logoPreview.startsWith("blob:")}
                  />
                ) : (
                  <StoreIcon className="size-7" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <Input
                  id="logo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => handleLogo(event.target.files?.[0] ?? null)}
                  disabled={saving}
                />
                <p className="text-xs text-muted-foreground">
                  JPG/PNG/WebP, maksimal 2 MB. Rasio persegi paling baik.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="storeName">Nama toko</Label>
            <Input
              id="storeName"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              required
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="storeSlug">Slug toko</Label>
            <Input
              id="storeSlug"
              value={form.slug}
              onChange={(event) => update("slug", event.target.value)}
              required
              disabled={saving}
            />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="tagline">Tagline</Label>
            <Input
              id="tagline"
              value={form.tagline ?? ""}
              onChange={(event) => update("tagline", event.target.value)}
              maxLength={160}
              disabled={saving}
            />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="description">Deskripsi</Label>
            <Textarea
              id="description"
              value={form.description ?? ""}
              onChange={(event) => update("description", event.target.value)}
              rows={4}
              maxLength={5000}
              disabled={saving}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Kontak & pengiriman</CardTitle>
          <CardDescription>
            Nomor WhatsApp dan lokasi asal yang dipakai saat checkout.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="whatsappNumber">Nomor WhatsApp</Label>
            <Input
              id="whatsappNumber"
              type="tel"
              inputMode="tel"
              value={form.whatsappNumber}
              onChange={(event) => update("whatsappNumber", event.target.value)}
              required
              disabled={saving}
            />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="originAddress">Alamat asal</Label>
            <Input
              id="originAddress"
              value={form.originAddress ?? ""}
              onChange={(event) => update("originAddress", event.target.value)}
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="originPostalCode">Kode pos asal</Label>
            <Input
              id="originPostalCode"
              inputMode="numeric"
              maxLength={5}
              value={form.originPostalCode ?? ""}
              onChange={(event) => update("originPostalCode", event.target.value)}
              required
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="originCity">Kota/kabupaten asal</Label>
            <Input
              id="originCity"
              value={form.originCity ?? ""}
              onChange={(event) => update("originCity", event.target.value)}
              required
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="originProvince">Provinsi asal</Label>
            <Input
              id="originProvince"
              value={form.originProvince ?? ""}
              onChange={(event) => update("originProvince", event.target.value)}
              required
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="originCityId">ID kota RajaOngkir</Label>
            <Input
              id="originCityId"
              value={form.originCityId ?? ""}
              onChange={(event) => update("originCityId", event.target.value)}
              placeholder="Contoh: 1571"
              disabled={saving}
            />
            <p className="text-xs text-muted-foreground">
              Opsional. Dipakai untuk menghitung ongkir; bisa diisi saat API kota tersedia.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="lowStockThreshold">Ambang stok rendah</Label>
            <Input
              id="lowStockThreshold"
              type="number"
              inputMode="numeric"
              min={0}
              value={form.lowStockThreshold}
              onChange={(event) => update("lowStockThreshold", Number(event.target.value) || 0)}
              disabled={saving}
            />
          </div>
        </CardContent>
      </Card>

      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {saved ? (
        <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">
          Pengaturan toko tersimpan.
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? "Menyimpan…" : "Simpan pengaturan"}
        </Button>
      </div>
    </form>
  );
}
