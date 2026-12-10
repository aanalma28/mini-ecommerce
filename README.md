# Mini E-Commerce Marketplace

Marketplace multi-penjual: pembeli tidak perlu membuat akun, cart tersimpan di
`localStorage`, dan checkout tiga langkah dipecah otomatis per toko lalu
dikirim ke WhatsApp masing-masing penjual.

Setiap penjual punya toko di `/toko/[slug]`, katalog, nomor WhatsApp, dan lokasi
asal ongkir sendiri. Pendaftaran penjual terbuka, tetapi toko harus disetujui
superadmin sebelum aktif.

## Stack

- Next.js 16 (App Router, TypeScript, Turbopack)
- Tailwind CSS 4 + shadcn/ui (Radix)
- PostgreSQL via Supabase + Storage + Realtime
- Vercel (deploy), RajaOngkir (satu key global, origin per toko), WhatsApp `wa.me`
- Vitest + Testing Library (unit/integration), Playwright (E2E)

## Prasyarat

- Node.js **24.15+**
- npm 11+
- Satu project Supabase

## Mulai

```bash
cp .env.example .env.local
# isi kredensial Supabase (lihat docs/SETUP.md)
npm install
npm run dev
```

Buka <http://localhost:3000>. **Penting:** `NEXT_PUBLIC_SUPABASE_URL` harus
berupa URL HTTPS project (`https://<ref>.supabase.co`), bukan connection string
`postgresql://`. Connection string disimpan di `SUPABASE_DB_URL` (server-only).

Panduan lengkap: [`docs/SETUP.md`](docs/SETUP.md).

## Script

| Perintah                                    | Fungsi                                            |
| ------------------------------------------- | ------------------------------------------------- |
| `npm run dev`                               | Development server                                |
| `npm run build`                             | Build produksi                                    |
| `npm run lint`                              | ESLint                                            |
| `npm run typecheck`                         | TypeScript tanpa emit                             |
| `npm test`                                  | Unit & component test                             |
| `npm run test:watch`                        | Vitest watch                                      |
| `ALLOW_DB_TESTS=1 npm run test:integration` | Integration test (data uji + cleanup di DB utama) |
| `npm run test:e2e`                          | Playwright E2E                                    |
| `npm run format`                            | Prettier                                          |

## Struktur

```
app/
  (store)/                 # placeholder storefront (diganti Segmen 5)
  api/health/              # health check
  layout.tsx
components/
  ui/                      # komponen shadcn/ui
lib/                       # env, format, konfigurasi situs
supabase/
  migrations/0001_init.sql # baseline marketplace
  seed.sql                 # superadmin + kategori
tests/
  unit/                    # unit & component test
  integration/             # integration test DB utama (guarded)
  e2e/                     # Playwright
docs/
  PRD.md                   # product requirements v2.0
  ERD.md                   # ERD + DBML + referensi SQL
  SETUP.md                 # Supabase, reset DB, env, ongkir
  SEGMENTS.md              # status & gate per segmen
```

## Status

**S1 selesai. S2 (baseline marketplace + data layer) selesai dan menunggu
review.** Berikutnya: auth seller/superadmin, registrasi, dan approval (S3).
Lihat [`docs/SEGMENTS.md`](docs/SEGMENTS.md).

## Keamanan

- `SUPABASE_SERVICE_ROLE_KEY` dan `SUPABASE_DB_URL` hanya untuk server.
- Jangan commit `.env.local`.
- Baseline `0001_init.sql` bersifat squash: reset schema `public` sebelum
  menjalankannya.
- Integration test hanya berjalan dengan `ALLOW_DB_TESTS=1` dan menolak
  `NODE_ENV=production`.
