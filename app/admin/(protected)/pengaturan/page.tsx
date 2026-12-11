import type { Metadata } from "next";

import { ChangePasswordForm } from "@/components/auth/change-password-form";
import {
  StoreSettingsForm,
  type StoreSettingsInitial,
} from "@/components/admin/store-settings-form";
import { requireSeller } from "@/lib/auth/context";

export const metadata: Metadata = {
  title: "Pengaturan Toko",
  robots: { index: false, follow: false },
};

export default async function StoreSettingsPage() {
  const { store } = await requireSeller();

  const initial: StoreSettingsInitial = {
    name: store.name,
    slug: store.slug,
    tagline: store.tagline,
    description: store.description,
    logoUrl: store.logo_url,
    whatsappNumber: store.whatsapp_number,
    originAddress: store.origin_address,
    originPostalCode: store.origin_postal_code,
    originCity: store.origin_city,
    originCityId: store.origin_city_id,
    originProvince: store.origin_province,
    lowStockThreshold: store.low_stock_threshold,
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Toko</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Pengaturan toko</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kelola profil, kontak WhatsApp, dan lokasi asal pengiriman.
        </p>
      </div>

      <StoreSettingsForm initial={initial} />
      <ChangePasswordForm />
    </div>
  );
}
