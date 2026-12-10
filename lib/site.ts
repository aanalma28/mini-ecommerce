export const siteConfig = {
  name: "Mini E-Commerce",
  shortName: "Mini",
  description:
    "Belanja cepat tanpa akun. Tambahkan produk ke keranjang, checkout tiga langkah, lalu kirim pesanan langsung ke WhatsApp toko.",
  url: process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000",
  locale: "id_ID",
  currency: "IDR",
} as const;

export type SiteConfig = typeof siteConfig;
