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
- Vercel (deploy), RajaOngkir Komerce (satu key global, origin per toko via kode pos), WhatsApp `wa.me`
- Vitest + Testing Library (unit/integration), Playwright (E2E)

## Prasyarat

- Node.js **20.9+** (disarankan 22/24)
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

Panduan lengkap: [`docs/SETUP.md`](docs/SETUP.md). Untuk deploy Vercel,
environment production, cron, dan rollback: [`docs/DEPLOY.md`](docs/DEPLOY.md).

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
| `ALLOW_DB_TESTS=1 npm run test:e2e`         | E2E production (build + start di port 3101)       |
| `npm run format`                            | Prettier                                          |

## Struktur

```
app/
  (store)/                 # storefront, katalog, toko, cart, checkout
  admin/                   # login, dashboard seller/superadmin
  api/                     # health, auth, checkout, seller, superadmin, cron
  daftar-penjual/          # registrasi penjual publik
  robots.ts / sitemap.ts   # SEO
  layout.tsx
components/
  admin/                   # dashboard, produk, pesanan, pengaturan
  auth/                    # form login/register, logout, guard UI
  checkout/                # checkout 3 langkah
  store/                   # katalog, cart, produk, toko
  ui/                      # komponen shadcn/ui
lib/
  api/                     # error handler + rate limit
  auth/                    # JWT, session, password, CSRF
  cart/                    # cart v2 + tracking
  realtime/                # topik HMAC + broadcast
  repositories/            # akses data per entitas
  shipping/                # RajaOngkir
  supabase/                # client server/public/browser
  validation/              # skema Zod
proxy.ts                   # guard peran + CSP nonce admin (Next 16)
supabase/
  migrations/0001_init.sql # baseline marketplace
  migrations/0002_auth.sql # rate limit auth
  migrations/0003_checkout.sql # checkout split atomik
  migrations/0004_order_status.sql # status order + restore stok
  migrations/0005_rate_limits.sql # rate limit endpoint publik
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
  DEPLOY.md                # deploy Vercel, env, cron, rollback
  screenshots/             # screenshot production per peran (desktop + mobile)
```

## Status

**S1–S9 kode selesai — S9 menunggu review; deploy Vercel tertunda.** S9
mencakup security headers + CSP, rate limit endpoint publik, health check
DB/storage, robots/sitemap, audit aksesibilitas WCAG, matriks responsive, E2E
production, dan runbook deploy. Deploy belum dijalankan karena CLI Vercel belum
login; lihat [`docs/DEPLOY.md`](docs/DEPLOY.md). Status detail di
[`docs/SEGMENTS.md`](docs/SEGMENTS.md).

## Keamanan

- `SUPABASE_SERVICE_ROLE_KEY` dan `SUPABASE_DB_URL` hanya untuk server.
- Jangan commit `.env.local`.
- CSP global + CSP nonce untuk `/admin`; HSTS aktif saat URL production HTTPS.
- Rate limit login/registrasi serta checkout, event cart, ongkir, kode pos, dan
  token realtime.
- Baseline `0001_init.sql` bersifat squash: reset schema `public` sebelum
  menjalankannya.
- Integration test hanya berjalan dengan `ALLOW_DB_TESTS=1` dan menolak
  `NODE_ENV=production`.
- E2E sekarang menjalankan build production di port 3101 secara otomatis.
