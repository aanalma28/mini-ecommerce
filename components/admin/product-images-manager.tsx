"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ImageIcon, Star, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_PRODUCT_IMAGES } from "@/lib/product-images";

export type ProductImageItem = {
  id: string;
  url: string;
  altText: string | null;
  isPrimary: boolean;
};

export function ProductImagesManager({
  productId,
  images,
  imageError = false,
}: {
  productId: string;
  images: ProductImageItem[];
  imageError?: boolean;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = fileRef.current?.files?.[0];

    if (!file) {
      setError("Pilih gambar terlebih dahulu.");
      return;
    }

    setError(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(`/api/seller/products/${productId}/images`, {
        method: "POST",
        body: formData,
      });
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        setError(body?.error?.message ?? "Gagal mengunggah gambar.");
        return;
      }

      if (fileRef.current) {
        fileRef.current.value = "";
      }

      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setUploading(false);
    }
  }

  async function handlePrimary(imageId: string) {
    setError(null);
    setBusyId(imageId);

    try {
      const response = await fetch(`/api/seller/products/${productId}/images/${imageId}`, {
        method: "PATCH",
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setError(body?.error?.message ?? "Gagal menetapkan gambar utama.");
        return;
      }

      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(imageId: string) {
    if (!window.confirm("Hapus gambar ini?")) {
      return;
    }

    setError(null);
    setBusyId(imageId);

    try {
      const response = await fetch(`/api/seller/products/${productId}/images/${imageId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setError(body?.error?.message ?? "Gagal menghapus gambar.");
        return;
      }

      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server.");
    } finally {
      setBusyId(null);
    }
  }

  const atLimit = images.length >= MAX_PRODUCT_IMAGES;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gambar produk</CardTitle>
        <CardDescription>
          Maksimal {MAX_PRODUCT_IMAGES} gambar. Gambar utama tampil di katalog.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {imageError ? (
          <p className="bg-amber-500/10 px-3 py-2 text-sm text-amber-700">
            Produk berhasil dibuat, tetapi gambar gagal diunggah. Coba unggah lagi di bawah.
          </p>
        ) : null}

        {images.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            <ImageIcon className="size-6" aria-hidden="true" />
            Belum ada gambar.
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {images.map((image) => (
              <li key={image.id} className="flex gap-3 rounded-lg border p-3">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-md bg-muted">
                  <Image
                    src={image.url}
                    alt={image.altText ?? "Gambar produk"}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  {image.isPrimary ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <Star className="size-3 fill-current" aria-hidden="true" />
                      Gambar utama
                    </span>
                  ) : (
                    <p className="text-xs text-muted-foreground">Gambar tambahan</p>
                  )}
                  <div className="flex flex-wrap gap-1">
                    {!image.isPrimary ? (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        disabled={busyId !== null}
                        onClick={() => handlePrimary(image.id)}
                      >
                        Jadikan utama
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="xs"
                      variant="destructive"
                      disabled={busyId !== null}
                      onClick={() => handleDelete(image.id)}
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                      Hapus
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleUpload} className="space-y-2 border-t pt-4">
          <Label htmlFor="productImage">Tambah gambar</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              ref={fileRef}
              id="productImage"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading || atLimit}
            />
            <Button type="submit" disabled={uploading || atLimit}>
              {uploading ? "Mengunggah…" : "Unggah"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            JPG/PNG/WebP, maksimal 2 MB.
            {atLimit ? " Batas gambar sudah tercapai." : ""}
          </p>
        </form>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
