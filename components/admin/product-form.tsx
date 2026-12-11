"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { slugify } from "@/lib/slug";
import type { ProductStatus } from "@/types/domain";

export type ProductFormInitial = {
  id: string;
  name: string;
  slug: string;
  categoryId: string | null;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  weightGrams: number;
  status: ProductStatus;
  isFeatured: boolean;
};

type CategoryOption = { id: string; name: string };

export function ProductForm({
  mode,
  initial,
  categories,
}: {
  mode: "create" | "edit";
  initial?: ProductFormInitial;
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [compareAtPrice, setCompareAtPrice] = useState(
    initial?.compareAtPrice != null ? String(initial.compareAtPrice) : "",
  );
  const [stock, setStock] = useState(initial ? String(initial.stock) : "0");
  const [weightGrams, setWeightGrams] = useState(initial ? String(initial.weightGrams) : "0");
  const [status, setStatus] = useState<ProductStatus>(initial?.status ?? "active");
  const [isFeatured, setIsFeatured] = useState(initial?.isFeatured ?? false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  function handleName(value: string) {
    setName(value);

    if (!slugTouched) {
      setSlug(slugify(value));
    }
  }

  function handleFile(file: File | null) {
    if (file && file.size > 2 * 1024 * 1024) {
      setError("Ukuran gambar maksimal 2 MB.");
      return;
    }

    setError(null);
    setImageFile(file);
  }

  async function uploadImage(productId: string, file: File): Promise<boolean> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("isPrimary", "true");
    const response = await fetch(`/api/seller/products/${productId}/images`, {
      method: "POST",
      body: formData,
    });

    return response.ok;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    setSaving(true);

    try {
      const payload = {
        name,
        slug: slug || slugify(name),
        categoryId: categoryId || null,
        description: description || undefined,
        price: Number(price),
        compareAtPrice: compareAtPrice === "" ? null : Number(compareAtPrice),
        stock: Number(stock),
        weightGrams: Number(weightGrams),
        status,
        isFeatured,
      };

      const endpoint =
        mode === "create" ? "/api/seller/products" : `/api/seller/products/${initial?.id}`;
      const response = await fetch(endpoint, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => null)) as {
        product?: { id: string };
        error?: { message?: string; details?: unknown };
      } | null;

      if (!response.ok) {
        setError(body?.error?.message ?? "Gagal menyimpan produk.");
        return;
      }

      if (mode === "create" && body?.product?.id) {
        const productId = body.product.id;

        if (imageFile) {
          const uploaded = await uploadImage(productId, imageFile);

          router.push(
            uploaded
              ? `/admin/products/${productId}/edit`
              : `/admin/products/${productId}/edit?imageError=1`,
          );
          router.refresh();
          return;
        }

        router.push(`/admin/products/${productId}/edit`);
        router.refresh();
        return;
      }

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
          <CardTitle>Informasi produk</CardTitle>
          <CardDescription>Nama, deskripsi, dan kategori produk.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">Nama produk</Label>
            <Input
              id="name"
              value={name}
              onChange={(event) => handleName(event.target.value)}
              required
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              value={slug}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(slugify(event.target.value));
              }}
              required
              disabled={saving}
            />
            <p className="text-xs text-muted-foreground">
              Unik per toko. Contoh: kopi-arabika-250g
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="categoryId">Kategori</Label>
            <select
              id="categoryId"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              disabled={saving}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <option value="">Tanpa kategori</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="description">Deskripsi</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              maxLength={5000}
              disabled={saving}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Harga & stok</CardTitle>
          <CardDescription>Semua nominal dalam rupiah.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="price">Harga jual</Label>
            <Input
              id="price"
              type="number"
              inputMode="decimal"
              min={0}
              step="1"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              required
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="compareAtPrice">Harga coret (opsional)</Label>
            <Input
              id="compareAtPrice"
              type="number"
              inputMode="decimal"
              min={0}
              step="1"
              value={compareAtPrice}
              onChange={(event) => setCompareAtPrice(event.target.value)}
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="stock">Stok</Label>
            <Input
              id="stock"
              type="number"
              inputMode="numeric"
              min={0}
              step="1"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
              required
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="weightGrams">Berat (gram)</Label>
            <Input
              id="weightGrams"
              type="number"
              inputMode="numeric"
              min={0}
              step="1"
              value={weightGrams}
              onChange={(event) => setWeightGrams(event.target.value)}
              required
              disabled={saving}
            />
            <p className="text-xs text-muted-foreground">Dipakai untuk menghitung ongkir.</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Publikasi</CardTitle>
          <CardDescription>Atur status dan sorotan produk.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <select
              id="status"
              value={status}
              onChange={(event) => setStatus(event.target.value as ProductStatus)}
              disabled={saving}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <option value="active">Aktif</option>
              <option value="draft">Draft</option>
              <option value="archived">Arsip</option>
            </select>
          </div>

          <label className="flex items-center gap-2 pt-6 text-sm">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(event) => setIsFeatured(event.target.checked)}
              disabled={saving}
              className="size-4 rounded border"
            />
            Tampilkan sebagai produk unggulan
          </label>

          {mode === "create" ? (
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="image">Gambar utama (opsional)</Label>
              <Input
                id="image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
                disabled={saving}
              />
              <p className="text-xs text-muted-foreground">
                JPG/PNG/WebP, maksimal 2 MB. Gambar lain bisa ditambahkan setelah produk dibuat.
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {saved ? (
        <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">
          Perubahan tersimpan.
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button asChild variant="outline">
          <Link href="/admin/products">Batal</Link>
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Menyimpan…" : mode === "create" ? "Buat produk" : "Simpan perubahan"}
        </Button>
      </div>
    </form>
  );
}
