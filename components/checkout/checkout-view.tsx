"use client";

import { CheckCircle2, ChevronLeft, Loader2, MapPin, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/lib/cart/context";
import { ensureSessionId } from "@/lib/cart/storage";
import { formatIDR } from "@/lib/format";
import {
  checkoutAddressSchema,
  checkoutCustomerSchema,
  type CheckoutAddress,
  type CheckoutCustomer,
  type ShippingRateOption,
} from "@/lib/validation/checkout";
import type { PostalCode } from "@/types/domain";

type Step = 1 | 2 | 3;

type RateState = {
  rates: ShippingRateOption[];
  pending: boolean;
  message?: string;
};

type SelectedShipping = {
  courier: string;
  service: string;
  etd: string;
  cost: number;
  pending: boolean;
};

const STEPS = [
  { id: 1, label: "Identitas" },
  { id: 2, label: "Alamat & ongkir" },
  { id: 3, label: "Review" },
] as const;

const emptyCustomer: CheckoutCustomer = { name: "", email: "", phone: "" };
const emptyAddress: CheckoutAddress = {
  postalCode: "",
  addressLine: "",
  village: "",
  district: "",
  city: "",
  province: "",
  destinationCityId: "",
  notes: "",
};

export function CheckoutView() {
  const router = useRouter();
  const { groups, subtotal, hydrated, count, clearCart } = useCart();
  const [step, setStep] = useState<Step>(1);
  const [customer, setCustomer] = useState<CheckoutCustomer>(emptyCustomer);
  const [address, setAddress] = useState<CheckoutAddress>(emptyAddress);
  const [postalQuery, setPostalQuery] = useState("");
  const [postalResults, setPostalResults] = useState<PostalCode[]>([]);
  const [postalLoading, setPostalLoading] = useState(false);
  const [showPostalResults, setShowPostalResults] = useState(false);
  const [rates, setRates] = useState<Record<string, RateState>>({});
  const [selectedShipping, setSelectedShipping] = useState<Record<string, SelectedShipping>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const tokenRef = useRef<string | null>(null);

  const grandTotal = useMemo(
    () =>
      groups.reduce(
        (total, group) => total + group.subtotal + (selectedShipping[group.storeId]?.cost ?? 0),
        0,
      ),
    [groups, selectedShipping],
  );

  useEffect(() => {
    const term = postalQuery.trim();

    // Kode pos dicari ke RajaOngkir setelah lengkap 5 digit.
    if (!/^\d{5}$/.test(term)) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/postal-codes?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        const body = (await response.json().catch(() => null)) as { items?: PostalCode[] } | null;

        if (!controller.signal.aborted) {
          setPostalResults(body?.items ?? []);
          setShowPostalResults(true);
        }
      } catch {
        // Abaikan; user dapat mengisi wilayah manual.
      } finally {
        if (!controller.signal.aborted) {
          setPostalLoading(false);
        }
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [postalQuery]);

  useEffect(() => {
    if (step !== 2 || address.postalCode.length !== 5 || !address.city || groups.length === 0) {
      return;
    }

    let cancelled = false;

    async function loadRates() {
      const entries = await Promise.all(
        groups.map(async (group) => {
          try {
            const response = await fetch("/api/shipping/rates", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                storeId: group.storeId,
                destinationPostalCode: address.postalCode,
                destinationVillage: address.village,
                destinationDistrict: address.district,
                destinationCityId: address.destinationCityId || undefined,
                destinationCity: address.city,
                destinationProvince: address.province,
                items: group.items.map((item) => ({
                  productId: item.productId,
                  quantity: item.qty,
                })),
              }),
            });
            const body = (await response.json().catch(() => null)) as
              (RateState & { error?: { message?: string } }) | null;

            if (!response.ok) {
              return [
                group.storeId,
                {
                  rates: [],
                  pending: true,
                  message: body?.error?.message ?? "Ongkir dikonfirmasi penjual.",
                },
              ] as const;
            }

            return [
              group.storeId,
              {
                rates: body?.rates ?? [],
                pending: Boolean(body?.pending),
                message: body?.message,
              },
            ] as const;
          } catch {
            return [
              group.storeId,
              {
                rates: [],
                pending: true,
                message: "Gagal memuat ongkir. Dikonfirmasi penjual.",
              },
            ] as const;
          }
        }),
      );

      if (cancelled) {
        return;
      }

      setRates(Object.fromEntries(entries));
      setSelectedShipping((previous) => {
        const next = { ...previous };

        for (const [storeId, state] of entries) {
          if (state.rates.length > 0) {
            const current = previous[storeId];
            const match = current
              ? state.rates.find(
                  (rate) => rate.courier === current.courier && rate.service === current.service,
                )
              : undefined;
            const rate = match ?? state.rates[0];

            next[storeId] = {
              courier: rate.courier,
              service: rate.service,
              etd: rate.etd,
              cost: rate.cost,
              pending: false,
            };
          } else {
            next[storeId] = {
              courier: "",
              service: "",
              etd: "",
              cost: 0,
              pending: true,
            };
          }
        }

        return next;
      });
    }

    // Debounce agar mengetik kelurahan/kecamatan manual tidak memicu banyak request.
    const timer = window.setTimeout(() => void loadRates(), 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    step,
    address.postalCode,
    address.village,
    address.district,
    address.city,
    address.province,
    address.destinationCityId,
    groups,
  ]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  function updateCustomer<K extends keyof CheckoutCustomer>(key: K, value: CheckoutCustomer[K]) {
    setCustomer((current) => ({ ...current, [key]: value }));
  }

  function updateAddress<K extends keyof CheckoutAddress>(key: K, value: CheckoutAddress[K]) {
    setAddress((current) => ({ ...current, [key]: value }));
  }

  function handlePostalChange(value: string) {
    setPostalQuery(value);
    setAddress((current) => ({ ...current, postalCode: value, destinationCityId: "" }));
    setRates({});
    setSelectedShipping({});
    setPostalResults([]);
    const complete = /^\d{5}$/.test(value.trim());
    setShowPostalResults(complete);
    setPostalLoading(complete);
  }

  function selectPostal(postal: PostalCode) {
    setAddress((current) => ({
      ...current,
      postalCode: postal.postal_code,
      village: postal.village,
      district: postal.district,
      city: postal.city,
      province: postal.province,
      destinationCityId: postal.city_id ?? "",
    }));
    setPostalQuery(postal.postal_code);
    setPostalResults([]);
    setShowPostalResults(false);
    setRates({});
    setSelectedShipping({});
  }

  function nextStep() {
    setError(null);

    if (step === 1) {
      const parsed = checkoutCustomerSchema.safeParse(customer);

      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Lengkapi data identitas.");
        return;
      }

      setStep(2);
      return;
    }

    if (step === 2) {
      const parsed = checkoutAddressSchema.safeParse(address);

      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? "Lengkapi alamat pengiriman.");
        return;
      }

      const missingShipping = groups.find((group) => !selectedShipping[group.storeId]);

      if (missingShipping) {
        setError(`Ongkir untuk ${missingShipping.storeName} belum siap.`);
        return;
      }

      setStep(3);
    }
  }

  async function submit() {
    setError(null);
    setSubmitting(true);

    try {
      const token = tokenRef.current ?? crypto.randomUUID();
      tokenRef.current = token;
      const sessionId = ensureSessionId();
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkoutToken: token,
          sessionId: sessionId || undefined,
          customer,
          address: {
            ...address,
            destinationCityId: address.destinationCityId || undefined,
            notes: address.notes || undefined,
          },
          items: groups.flatMap((group) =>
            group.items.map((item) => ({
              productId: item.productId,
              storeId: group.storeId,
              quantity: item.qty,
            })),
          ),
          shipping: groups.map((group) => {
            const selected = selectedShipping[group.storeId];

            return {
              storeId: group.storeId,
              courier: selected?.courier,
              service: selected?.service,
              etd: selected?.etd,
              cost: selected?.cost ?? 0,
              pending: selected?.pending ?? true,
            };
          }),
        }),
      });
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;

      if (!response.ok) {
        setError(body?.error?.message ?? "Checkout gagal. Coba lagi.");
        return;
      }

      clearCart();
      router.push(`/checkout/sukses/${token}`);
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 px-6 py-16 text-center">
          <ShoppingBag className="size-8 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="text-lg font-medium">Keranjang kosong</p>
            <p className="mt-1 text-sm text-muted-foreground">Tambahkan produk sebelum checkout.</p>
          </div>
          <Button asChild variant="outline">
            <Link href="/produk">Jelajahi produk</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="sticky top-16 z-30 -mx-4 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          {STEPS.map((item) => {
            const complete = step > item.id;
            const active = step === item.id;

            return (
              <div key={item.id} className="flex flex-1 items-center gap-2">
                <span
                  className={
                    complete || active
                      ? "flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
                      : "flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
                  }
                >
                  {complete ? <CheckCircle2 className="size-4" aria-hidden="true" /> : item.id}
                </span>
                <span
                  className={
                    active
                      ? "hidden text-sm font-medium text-foreground sm:inline"
                      : "hidden text-sm text-muted-foreground sm:inline"
                  }
                >
                  {item.label}
                </span>
                {item.id < 3 ? (
                  <span className={complete ? "h-px flex-1 bg-primary" : "h-px flex-1 bg-border"} />
                ) : null}
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground sm:hidden">
          Langkah {step} dari 3 — {STEPS[step - 1]?.label}
        </p>
      </div>

      {step === 1 ? (
        <Card>
          <CardHeader>
            <CardTitle>Identitas pembeli</CardTitle>
            <CardDescription>Cukup tiga data. Tanpa membuat akun.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="customerName">Nama lengkap</Label>
              <Input
                id="customerName"
                autoComplete="name"
                value={customer.name}
                onChange={(event) => updateCustomer("name", event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerEmail">Email</Label>
              <Input
                id="customerEmail"
                type="email"
                autoComplete="email"
                value={customer.email}
                onChange={(event) => updateCustomer("email", event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="customerPhone">Nomor HP / WhatsApp</Label>
              <Input
                id="customerPhone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={customer.phone}
                onChange={(event) => updateCustomer("phone", event.target.value)}
                required
              />
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Alamat pengiriman</CardTitle>
              <CardDescription>Masukkan kode pos, wilayah terisi otomatis.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="relative space-y-2">
                <Label htmlFor="postalCode">Kode pos</Label>
                <Input
                  id="postalCode"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={5}
                  value={postalQuery}
                  placeholder="Contoh: 59372"
                  onChange={(event) => handlePostalChange(event.target.value)}
                  onFocus={() => {
                    if (postalResults.length > 0) setShowPostalResults(true);
                  }}
                  required
                />
                {postalLoading ? (
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Loader2 className="size-3 animate-spin" aria-hidden="true" />
                    Mencari kode pos…
                  </p>
                ) : null}
                {showPostalResults && postalResults.length > 0 ? (
                  <ul className="absolute top-full right-0 left-0 z-20 mt-1 max-h-56 overflow-y-auto rounded-lg border bg-popover shadow-md">
                    {postalResults.map((postal) => (
                      <li key={`${postal.postal_code}-${postal.village}-${postal.district}`}>
                        <button
                          type="button"
                          className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
                          onClick={() => selectPostal(postal)}
                        >
                          <span className="font-medium">{postal.postal_code}</span> {postal.village}
                          , {postal.district}, {postal.city}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {!postalLoading &&
                postalQuery.trim().length === 5 &&
                postalResults.length === 0 &&
                !address.city ? (
                  <p className="text-xs text-muted-foreground">
                    Kode pos tidak ditemukan. Isi wilayah secara manual.
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="addressLine">Alamat jalan & nomor</Label>
                <Input
                  id="addressLine"
                  autoComplete="street-address"
                  value={address.addressLine}
                  onChange={(event) => updateAddress("addressLine", event.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="village">Kelurahan/desa</Label>
                <Input
                  id="village"
                  value={address.village}
                  onChange={(event) => updateAddress("village", event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="district">Kecamatan</Label>
                <Input
                  id="district"
                  value={address.district}
                  onChange={(event) => updateAddress("district", event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">Kota/kabupaten</Label>
                <Input
                  id="city"
                  value={address.city}
                  onChange={(event) => updateAddress("city", event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="province">Provinsi</Label>
                <Input
                  id="province"
                  value={address.province}
                  onChange={(event) => updateAddress("province", event.target.value)}
                  required
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ongkir per toko</CardTitle>
              <CardDescription>Setiap toko menghitung ongkir dari lokasi asalnya.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {groups.map((group) => {
                const rateState = rates[group.storeId];
                const selected = selectedShipping[group.storeId];

                return (
                  <div key={group.storeId} className="rounded-lg border p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">{group.storeName}</p>
                        <p className="text-xs text-muted-foreground">
                          {group.items.length} produk · {formatIDR(group.subtotal)}
                        </p>
                      </div>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3" aria-hidden="true" />
                        {group.storeName}
                      </p>
                    </div>

                    <div className="mt-3">
                      {!rateState ? (
                        <p className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                          Mengecek ongkir…
                        </p>
                      ) : rateState.rates.length > 0 ? (
                        <div className="space-y-1">
                          <Label htmlFor={`shipping-${group.storeId}`}>Pilih layanan</Label>
                          <select
                            id={`shipping-${group.storeId}`}
                            value={selected ? `${selected.courier}|${selected.service}` : ""}
                            onChange={(event) => {
                              const [courier, service] = event.target.value.split("|");
                              const rate = rateState.rates.find(
                                (item) => item.courier === courier && item.service === service,
                              );

                              if (rate) {
                                setSelectedShipping((current) => ({
                                  ...current,
                                  [group.storeId]: {
                                    courier: rate.courier,
                                    service: rate.service,
                                    etd: rate.etd,
                                    cost: rate.cost,
                                    pending: false,
                                  },
                                }));
                              }
                            }}
                            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                          >
                            {rateState.rates.map((rate) => (
                              <option
                                key={`${rate.courier}-${rate.service}`}
                                value={`${rate.courier}|${rate.service}`}
                              >
                                {rate.courier.toUpperCase()} {rate.service} — {formatIDR(rate.cost)}
                                {rate.etd ? ` (${rate.etd})` : ""}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className="text-sm">
                          <p className="font-medium">Ongkir dikonfirmasi penjual</p>
                          <p className="text-xs text-muted-foreground">
                            {rateState.message ??
                              "Penjual akan menghubungi Anda untuk biaya pengiriman."}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Review pesanan</CardTitle>
              <CardDescription>
                Periksa kembali sebelum pesanan dikirim ke WhatsApp penjual.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-sm">
                <p className="font-medium">{customer.name}</p>
                <p className="text-muted-foreground">
                  {customer.email} · {customer.phone}
                </p>
                <p className="mt-1 text-muted-foreground">
                  {address.addressLine}, {address.village}, {address.district}, {address.city},{" "}
                  {address.province} {address.postalCode}
                </p>
              </div>

              <div className="divide-y">
                {groups.map((group) => {
                  const selected = selectedShipping[group.storeId];
                  const total = group.subtotal + (selected?.cost ?? 0);

                  return (
                    <div key={group.storeId} className="space-y-2 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium">{group.storeName}</p>
                        <p className="text-sm font-medium">{formatIDR(total)}</p>
                      </div>
                      <ul className="space-y-1 text-sm">
                        {group.items.map((item) => (
                          <li key={item.productId} className="flex justify-between gap-2">
                            <span>
                              {item.name} <span className="text-muted-foreground">×{item.qty}</span>
                            </span>
                            <span>{formatIDR(item.price * item.qty)}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>
                          Ongkir{" "}
                          {selected?.pending
                            ? "dikonfirmasi penjual"
                            : `${selected?.courier?.toUpperCase() ?? ""} ${
                                selected?.service ?? ""
                              }`.trim()}
                        </span>
                        <span>{selected?.pending ? "—" : formatIDR(selected?.cost ?? 0)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Catatan (opsional)</Label>
                <Textarea
                  id="notes"
                  value={address.notes ?? ""}
                  onChange={(event) => updateAddress("notes", event.target.value)}
                  maxLength={500}
                  rows={3}
                />
              </div>

              <div className="flex items-center justify-between border-t pt-4">
                <span className="font-medium">Total</span>
                <span className="text-lg font-semibold">{formatIDR(grandTotal)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {count} item dari {groups.length} toko. Setelah pesanan dibuat, Anda akan diarahkan
                ke halaman sukses dengan tombol WhatsApp per toko.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col-reverse justify-between gap-2 sm:flex-row">
        {step > 1 ? (
          <Button
            type="button"
            variant="outline"
            className="gap-2"
            onClick={() => setStep((current) => (current - 1) as Step)}
            disabled={submitting}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Kembali
          </Button>
        ) : (
          <span />
        )}

        {step < 3 ? (
          <Button type="button" onClick={nextStep}>
            Lanjut
          </Button>
        ) : (
          <Button type="button" onClick={submit} disabled={submitting}>
            {submitting ? "Membuat pesanan…" : "Buat pesanan & kirim WhatsApp"}
          </Button>
        )}
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Subtotal produk: {formatIDR(subtotal)} · {count} item
      </p>
    </div>
  );
}
