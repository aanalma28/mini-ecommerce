# Dokumentasi Mini E-Commerce — Paket Submission

Mini E-Commerce adalah marketplace multi-penjual dengan **guest checkout**
(tanpa login), **keranjang multi-produk**, dan **dashboard admin real-time**.

- **Aplikasi live:** https://mini-ecommerce-mu-lime.vercel.app
- **Stack:** Next.js 16 · Supabase (PostgreSQL, Storage, Realtime) · Vercel ·
  RajaOngkir (Komerce) · WhatsApp `wa.me`

## Isi paket

| Dokumen yang diminta | File |
| --- | --- |
| PRD (Product Requirement Document) | [PRD.md](./PRD.md) |
| ERD (Entity Relationship Diagram) | [ERD.md](./ERD.md) · gambar: [diagrams/erd.png](./diagrams/erd.png) |
| Flowchart / alur pikir sistem | [FLOWCHART.md](./FLOWCHART.md) · gambar: [diagrams/](./diagrams/) |
| Log prompting AI + alur pengerjaan | [LOG-PROMPT-AI.md](./LOG-PROMPT-AI.md) |
| Screenshots (dokumentasi pengguna) | [screenshots/README.md](./screenshots/README.md) |

Dokumen teknis tambahan: [SETUP.md](./SETUP.md) (menjalankan lokal),
[DEPLOY.md](./DEPLOY.md) (deploy Vercel), [SEGMENTS.md](./SEGMENTS.md)
(rencana kerja per segmen S1–S9).

## Pemenuhan spesifikasi tes

| Spesifikasi | Implementasi |
| --- | --- |
| Pemesanan tanpa login (guest checkout) | Pilih produk & jumlah → checkout 3 langkah (identitas, alamat & ongkir, review) tanpa akun |
| Multi-produk dalam satu transaksi | Keranjang multi-produk, bahkan lintas toko; pesanan otomatis dipecah per toko secara atomik |
| Dashboard admin terproteksi login | Login email + password (bcrypt, JWT di cookie httpOnly); peran penjual & superadmin |
| Data transaksi real-time | Supabase Realtime broadcast → dashboard refresh otomatis; fallback polling 15 detik |
| Tabel rinci, ringkasan statistik, grafik | Kartu ringkasan, grafik pendapatan 7 hari & per jam, tabel pesanan |
| Responsif | Diuji desktop 1440 px dan mobile Pixel 7 (lihat screenshots) |
| Bonus: Next.js + Supabase + Vercel | ✅ Live di Vercel dengan CI GitHub Actions |
| Penggunaan AI coding tools | ✅ Lihat [LOG-PROMPT-AI.md](./LOG-PROMPT-AI.md) |

## Fitur tambahan

- Marketplace multi-penjual dengan registrasi penjual + approval superadmin.
- Ongkir otomatis RajaOngkir: 12 kurir, urutan termurah/tercepat, filter kurir.
- Alamat terisi otomatis dari kode pos untuk seluruh Indonesia.
- Pesanan dikirim ke WhatsApp penjual per toko.
- Riwayat pesanan & status invoice untuk pembeli tanpa login.
- Insight keranjang untuk penjual (produk yang sering ditambahkan ke cart).
- Keamanan: rate limiting, validasi Zod, isolasi data per toko (RLS + cek
  server), checkout idempoten.
