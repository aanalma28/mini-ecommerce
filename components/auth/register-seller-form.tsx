"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { slugify } from "@/lib/slug";

type FormState = {
  fullName: string;
  email: string;
  password: string;
  storeName: string;
  storeSlug: string;
  whatsappNumber: string;
  originPostalCode: string;
  originCity: string;
  originProvince: string;
  originAddress: string;
};

const initialState: FormState = {
  fullName: "",
  email: "",
  password: "",
  storeName: "",
  storeSlug: "",
  whatsappNumber: "",
  originPostalCode: "",
  originCity: "",
  originProvince: "",
  originAddress: "",
};

export function RegisterSellerForm() {
  const [form, setForm] = useState<FormState>(initialState);
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleStoreName(value: string) {
    setForm((current) => ({
      ...current,
      storeName: value,
      storeSlug: slugTouched ? current.storeSlug : slugify(value),
    }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          storeSlug: form.storeSlug || slugify(form.storeName),
          originAddress: form.originAddress || undefined,
        }),
      });
      const body = (await response.json().catch(() => null)) as {
        message?: string;
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        setError(body?.error?.message ?? "Pendaftaran gagal. Periksa kembali data Anda.");
        return;
      }

      setSuccess(true);
    } catch {
      setError("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="space-y-4 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <CheckCircle2 className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <p className="text-lg font-medium">Pendaftaran diterima</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Toko Anda menunggu persetujuan superadmin. Setelah disetujui, Anda bisa masuk ke
            dashboard penjual.
          </p>
        </div>
        <Button asChild className="w-full">
          <Link href="/admin/login">Kembali ke halaman masuk</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="fullName">Nama lengkap</Label>
          <Input
            id="fullName"
            autoComplete="name"
            value={form.fullName}
            onChange={(event) => update("fullName", event.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={form.password}
            onChange={(event) => update("password", event.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="storeName">Nama toko</Label>
          <Input
            id="storeName"
            value={form.storeName}
            onChange={(event) => handleStoreName(event.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="storeSlug">Slug toko</Label>
          <Input
            id="storeSlug"
            value={form.storeSlug}
            onChange={(event) => {
              setSlugTouched(true);
              update("storeSlug", slugify(event.target.value));
            }}
            required
            disabled={loading}
          />
          <p className="text-xs text-muted-foreground">
            Alamat toko: /toko/{form.storeSlug || "nama-toko"}
          </p>
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="whatsappNumber">Nomor WhatsApp</Label>
          <Input
            id="whatsappNumber"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="08xx"
            value={form.whatsappNumber}
            onChange={(event) => update("whatsappNumber", event.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="originPostalCode">Kode pos asal</Label>
          <Input
            id="originPostalCode"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={5}
            value={form.originPostalCode}
            onChange={(event) => update("originPostalCode", event.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="originCity">Kota/kabupaten asal</Label>
          <Input
            id="originCity"
            value={form.originCity}
            onChange={(event) => update("originCity", event.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="originProvince">Provinsi asal</Label>
          <Input
            id="originProvince"
            value={form.originProvince}
            onChange={(event) => update("originProvince", event.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="originAddress">Alamat asal (opsional)</Label>
          <Input
            id="originAddress"
            value={form.originAddress}
            onChange={(event) => update("originAddress", event.target.value)}
            disabled={loading}
          />
        </div>
      </div>

      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Mendaftarkan…" : "Daftarkan toko"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link href="/admin/login" className="font-medium text-foreground underline">
          Masuk
        </Link>
      </p>
    </form>
  );
}
