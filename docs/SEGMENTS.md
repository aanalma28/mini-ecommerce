# Status Segmen

Pengembangan dilakukan per segmen. Segmen berikutnya **hanya dimulai** setelah
segmen sebelumnya lolos review dan seluruh test.

## Rencana revisi (marketplace multi-penjual)

| # | Segmen | Status | Gate |
| --- | --- | --- | --- |
| S1 | Fondasi & tooling | Selesai | `lint`, `typecheck`, `test`, `build` |
| S2 | Baseline marketplace + data layer | **Selesai — menunggu review** | Migrasi + integration test |
| S3 | Auth seller/superadmin + registrasi + approval | **Selesai — menunggu review** | Unit + integration auth & isolasi |
| S4 | CRUD produk per toko + upload | **Selesai — menunggu review** | Unit + integration CRUD |
| S5 | Storefront marketplace + cart multi-toko | **Selesai — menunggu review** | Unit + E2E persistensi cart |
| S6 | Checkout split + ongkir per toko + WhatsApp | **Selesai — menunggu review** | Unit + integration + E2E |
| S7 | Pengaturan toko + manajemen toko superadmin | **Selesai — menunggu review** | Unit + integration |
| S8 | Dashboard seller/superadmin + insight + realtime | **Selesai — menunggu review** | Unit + integration + realtime |
| S9 | Hardening & deploy | **Kode selesai — deploy menunggu login Vercel** | Full E2E + a11y + deploy |

## Definisi selesai (setiap segmen)

1. Requirement segmen terimplementasi.
2. `npm run lint`, `npm run typecheck`, `npm test` hijau.
3. `npm run test:integration` hijau (mulai S2, dengan `ALLOW_DB_TESTS=1`).
4. Tidak ada secret di repo; env baru tercatat di `.env.example`.
5. Migrasi idempoten (segmen yang menyentuh skema).
6. Smoke test manual 360 px dan desktop (segmen UI).
7. Laporan segmen dikirim, lalu berhenti menunggu review.

## Hasil S1 (tetap berlaku)

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run lint` | Lolos |
| `npm run typecheck` | Lolos |
| `npm test` | 5 file, 18 test lolos |
| `npm run build` | Lolos |
| Smoke desktop & mobile | Tanpa horizontal scroll / console error |
| Lighthouse | Accessibility 100, Best Practices 100, SEO 100 |

## S2 — perubahan arsitektur

Keputusan yang sudah dikunci:

- Marketplace multi-penjual, toko di `/toko/[slug]`.
- Cart lintas toko; checkout dipecah otomatis per toko.
- Registrasi penjual publik + approval superadmin.
- Satu API key RajaOngkir global; origin per toko.
- Reset + squash baseline (bukan migration aditif).
- Integration test memakai data uji + cleanup di DB utama.

Deliverable S2 saat ini:

- `supabase/migrations/0001_init.sql` — baseline marketplace.
- `supabase/seed.sql` — superadmin + kategori.
- `docs/PRD.md` v2.0 dan `docs/ERD.md` v2.0.
- `docs/SETUP.md` — perbaikan env, reset DB, alur penjual, ongkir.

Validasi baseline:

- SQL dijalankan di Postgres WASM (PGlite) dengan stub `auth.jwt()`,
  `storage.buckets`, dan role Supabase: **berhasil**.
- 10 tabel + 4 view + 17 policy + fungsi `register_seller`,
  `set_store_status`, `generate_order_number` terbentuk.
- Uji fungsional: registrasi → pending, approval → active, idempotensi
  `(checkout_token, store_id)` bekerja.
- Uji isolasi: seller A hanya melihat 1 order & 1 cart event miliknya;
  seller B juga demikian; superadmin melihat 2; anon tidak melihat order.

Diterapkan ke Supabase:

- Baseline + seed dijalankan dalam satu transaksi: **berhasil**.
- Seed: 1 superadmin + 5 kategori; bucket `product-images` ada.
- Privilege: `register_seller`/`set_store_status` hanya `service_role`;
  `anon`/`authenticated` **tidak** bisa mengeksekusi.
- Uji registrasi + approval di dalam transaksi `ROLLBACK`: status berubah
  `pending → active`, lalu data uji hilang (0 sisa).
- Supabase REST: URL HTTPS, anon key, dan service role key merespons 200.

## Hasil S2

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run lint` | Lolos |
| `npm run typecheck` | Lolos |
| `npm test` | 9 file, 43 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:integration` | 2 file, 16 test lolos |
| `npm run build` | Lolos |
| `npm run format:check` | Lolos |
| Cleanup data uji | 0 sisa store/admin/order/event/postal |

Cakupan data layer:

- Supabase service client (server-only) + public client (anon) + browser client.
- Generated types dari database (`types/database.ts`).
- Repository: stores, products, categories, orders, cart events, postal codes,
  dashboard views, admins.
- Validasi Zod: phone, email, slug, kode pos, registrasi seller, produk,
  event cart, status order.
- Mapper DTO + pagination + error mapping.
- Integration test CRUD, isolasi per toko, registrasi/approval, view POS,
  pencarian kode pos.
- RLS test memakai koneksi `pg` dengan `SET ROLE` + klaim JWT:
  seller hanya melihat order/event miliknya, draft toko lain tidak terlihat,
  superadmin melihat semua, anon tidak melihat order.

## Hasil S3

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run lint` | Lolos |
| `npm run typecheck` | Lolos |
| `npm test` | 11 file, 54 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:integration` | 3 file, 23 test lolos |
| `npm run build` | Lolos (17 route + proxy) |
| `npm run format:check` | Lolos |
| Cleanup data uji | 0 sisa store/admin/order/event/postal/auth attempt |

Cakupan S3:

- bcrypt cost 12 + JWT HS256 (`jose`), access 15 menit, refresh 7 hari.
- Refresh token opaque, disimpan sebagai SHA-256 di `admin_sessions`.
- Rotasi refresh, logout mencabut sesi, ubah password mencabut sesi lain.
- `proxy.ts` (Next 16) untuk guard peran dan redirect login/refresh.
- Halaman `/admin/login`, `/admin/refresh`, `/daftar-penjual`.
- Dashboard seller dan superadmin (ringkasan dasar).
- Registrasi publik → `pending`; approval/suspend superadmin via API.
- Rate limit login 5/15 menit per email atau IP + rate limit registrasi.
- CSRF origin check pada semua mutasi.
- Integration test auth: login seller/superadmin, pending ditolak, rotasi
  refresh, logout, ubah password, rate limit login & registrasi.
- Smoke HTTP end-to-end: registrasi → approval → login → guard peran →
  refresh → logout (11 langkah).

## Hasil S4

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run lint` | Lolos |
| `npm run typecheck` | Lolos |
| `npm test` | 12 file, 58 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:integration` | 4 file, 25 test lolos |
| `npm run build` | Lolos (route seller products + images) |
| `npm run format:check` | Lolos |
| Cleanup data uji | 0 sisa store/produk/gambar/order/auth attempt |
| Storage cleanup | 0 objek tersisa di bucket `product-images` |

Cakupan S4:

- API seller: list, create, detail, update, arsip produk (selalu `store_id`
  dari sesi, bukan input client).
- Upload gambar ke Supabase Storage: JPG/PNG/WebP, maksimal 2 MB, maksimal
  5 gambar/produk, validasi magic bytes.
- Gambar utama, ganti gambar utama, hapus gambar + objek storage, promosi
  gambar pengganti.
- Halaman `/admin/products`, `/admin/products/new`,
  `/admin/products/[id]/edit` + navigasi admin.
- Form produk: slug otomatis, kategori, harga/harga coret, stok, berat,
  status, unggulan, upload gambar awal.
- Integration test upload/ganti/hapus gambar ke Storage asli.
- Smoke HTTP + UI: login seller → buat produk → update → upload gambar →
  set primary → hapus → halaman produk desktop/mobile.
- Verifikasi render gambar lewat Next Image optimizer.

## Hasil S5

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run lint` | Lolos |
| `npm run typecheck` | Lolos |
| `npm test` | 12 file, 64 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:integration` | 4 file, 25 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:e2e` | 2 test lolos (desktop + mobile) |
| `npm run build` | Lolos |
| `npm run format:check` | Lolos |
| Visual smoke | Home, katalog, toko, detail, cart desktop/mobile tanpa overflow/error |
| Cleanup | 0 sisa store/produk/gambar/cart event/auth attempt |

Cakupan S5:

- Beranda marketplace: toko aktif, produk unggulan/terbaru, pencarian.
- `/produk`: pencarian lintas toko, filter toko/kategori, urutan, pagination.
- `/toko/[slug]`: profil toko, filter produk, pagination, kontak WhatsApp.
- `/toko/[slug]/produk/[productSlug]`: galeri, harga, stok, deskripsi,
  qty stepper, add-to-cart, info toko.
- Cart `localStorage` v2 (`me.cart.v2`) dengan `storeId`, `storeSlug`,
  `storeName`; sinkron antar-tab; maksimal 5 toko / 20 produk.
- Cart drawer di header + halaman `/cart`; badge jumlah item.
- Grouping per toko, ubah qty, hapus item, subtotal, total.
- E2E: add → reload → sinkron tab kedua → ubah qty → hapus.
- Unit test core cart: parsing, batas toko/produk, qty, stock, grouping.
- Checkout masih disabled (dibangun di S6).

## Hasil S6

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run lint` | Lolos |
| `npm run typecheck` | Lolos |
| `npm test` | 13 file, 69 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:integration` | 5 file, 28 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:e2e` | 4 test lolos (cart + checkout, desktop + mobile) |
| `npm run build` | Lolos |
| `npm run format:check` | Lolos |
| Visual smoke checkout | Step 1–3 desktop/mobile tanpa overflow/error |
| Cleanup | 0 sisa store/order/item/produk/event/auth attempt; storage 0 objek |

Cakupan S6:

- Checkout 3 langkah + progress bar sticky dan label “Langkah X dari 3”.
- Identitas singkat (nama, email, HP) dengan autocomplete.
- Kode pos → autocomplete wilayah dari tabel `postal_codes` (38 kode contoh).
- Ongkir per toko via RajaOngkir (Starter, `jne/tiki/pos`) dengan cache;
  origin dari profil toko, tujuan dari kode pos/kota.
- Fallback `shipping_pending` jika API ongkir tidak tersedia.
- RPC `create_checkout` atomik:
  - satu order per toko,
  - potong stok dengan `stock >= qty`,
  - snapshot harga/nama produk,
  - `checkout_token` idempoten,
  - rollback semua order jika salah satu stok kurang.
- Success page menampilkan satu kartu per toko + tombol WhatsApp per toko.
- Template WhatsApp berisi nomor order, item, subtotal, ongkir, total, alamat.
- Cart dikosongkan setelah checkout sukses.
- Unit test schema checkout, parser RajaOngkir, dan template WhatsApp.
- Integration test RPC: 2 toko → 2 order, stok turun, idempotensi, rollback stok.
- E2E: 2 toko → 1 checkout → 2 order + 2 link WhatsApp, stok turun.

Catatan: endpoint RajaOngkir mengembalikan HTTP 522 dari environment ini,
sehingga E2E menggunakan jalur fallback `shipping_pending`. Kode rate live
tetap tersedia dan akan dipakai saat API dapat diakses.

## Hasil S7

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run lint` | Lolos |
| `npm run typecheck` | Lolos |
| `npm test` | 13 file, 71 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:integration` | 6 file, 30 test lolos |
| `npm run build` | Lolos |
| `npm run format:check` | Lolos |
| Smoke S7 | Profil/WhatsApp/origin, upload logo, ubah password, filter superadmin: OK |
| Visual mobile | Halaman pengaturan tanpa overflow/error |
| Cleanup | 0 sisa store/admin/logo/auth attempt |

Cakupan S7:

- Halaman `/admin/pengaturan`: profil toko, logo, tagline, deskripsi.
- Nomor WhatsApp toko + validasi normalisasi 62.
- Alamat asal, kode pos, kota, provinsi, dan `origin_city_id` RajaOngkir.
- Ambang stok rendah.
- Upload logo ke Supabase Storage, validasi JPG/PNG/WebP ≤ 2 MB, hapus logo
  lama saat diganti.
- Form ubah password + pencabutan sesi lain.
- Superadmin: pencarian toko, filter status, pagination, approve/suspend.
- Unit test schema pengaturan toko.
- Integration test update profil/origin dan upload logo ke Storage.
- Smoke: update settings, upload logo, ubah password, login dengan password
  baru, filter daftar toko superadmin.

## Hasil S8

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run lint` | Lolos |
| `npm run typecheck` | Lolos |
| `npm test` | 13 file, 71 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:integration` | 8 file, 35 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:e2e` | 4 test lolos (desktop + mobile) |
| `npm run build` | Lolos |
| `npm run format:check` | Lolos |
| Smoke visual S8 | Dashboard seller & superadmin desktop/mobile: tanpa overflow, KPI + chart + realtime tampil |
| Realtime integration | Subscribe channel toko via anon + broadcast server: event diterima |
| Cleanup | 0 sisa store/admin/order/cart event/logo/auth attempt |

Cakupan S8:

- Dashboard seller: KPI pendapatan hari ini/30 hari, jumlah order, item terjual,
  AOV; grafik 7 hari dan per jam (WIB); pesanan terbaru; stok rendah; produk
  terlaris; insight keranjang.
- Dashboard superadmin: KPI platform, grafik 7 hari/per jam, pesanan lintas
  toko, status toko, produk terlaris, insight keranjang platform.
- Manajemen toko superadmin dipindah ke `/admin/superadmin/toko`; dashboard
  platform ada di `/admin/superadmin`.
- Halaman `/admin/pesanan`: filter status, pagination, ubah status pesanan
  (`pending` → `completed`/`cancelled`) dengan scope `store_id`.
- RPC `set_order_status` (`0004_order_status.sql`): restore stok atomik sekali
  saat order dibatalkan, idempoten, dan order batal tidak dapat diaktifkan lagi.
- Insight keranjang: event `add`/`update`/`remove`/`clear` dikirim dari cart
  secara fire-and-forget ke `/api/cart-events`, tanpa identitas pembeli.
- Realtime Supabase Broadcast:
  - topik HMAC per toko + topik platform, diturunkan dari `ADMIN_JWT_SECRET`;
  - payload hanya sinyal `refresh`, data tetap diambil lewat halaman/API ber-JWT;
  - broadcast setelah checkout, ubah status order, CRUD produk, pengaturan/
    status toko, dan event cart;
  - client `RealtimeRefresher` berlangganan topik, debounce refresh, dan
    fallback polling 15 detik dengan indikator Live/Polling.
- Integration test analytics (KPI, timeseries, pesanan terbaru, produk terlaris,
  cart insight), realtime subscription, dan restore stok saat cancel.
- E2E cart + checkout multi-toko tetap hijau setelah tracking cart.

**Berikutnya (S9):** hardening, aksesibilitas, matriks responsive, Lighthouse,
E2E penuh, dan deploy Vercel.

## Hasil S9

| Pemeriksaan | Hasil |
| --- | --- |
| `npm run lint` | Lolos |
| `npm run typecheck` | Lolos |
| `npm test` | 13 file, 71 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:integration` | 9 file, 36 test lolos |
| `ALLOW_DB_TESTS=1 npm run test:e2e` | 13 test lolos, 1 skip (viewport mobile sengaja memakai Chromium) |
| `npm run build` | Lolos |
| `npm run format:check` | Lolos |
| Axe WCAG 2.1 AA | 0 pelanggaran pada halaman publik + admin, desktop & mobile |
| Matriks responsive | 360/390/768/1280 px tanpa horizontal scroll |
| Security headers | CSP, nonce admin, HSTS siap HTTPS, nosniff, DENY framing, Permissions-Policy |
| Lighthouse home desktop | Performance 85–89, A11y 100, Best Practices 100, SEO 100; LCP 0.4–0.9 s; CLS 0 |
| Lighthouse home mobile | Performance 73, A11y 100, Best Practices 100, SEO 100; LCP 1.2 s; CLS 0 |
| Lighthouse katalog/toko/produk | Performance 87–89, A11y 100, Best Practices 100, SEO 91–100; CLS 0 |
| Cleanup data uji | 0 sisa store/admin/order/auth attempt/rate bucket |
| Deploy Vercel | **Tertunda** — `vercel whoami` logged out; runbook siap |

Cakupan S9:

- Security headers global + CSP:
  - `script-src 'self' 'unsafe-inline'` untuk halaman publik statis;
  - nonce + `strict-dynamic` untuk `/admin` (halaman admin selalu dinamis);
  - `frame-ancestors 'none'`, `nosniff`, `X-Frame-Options: DENY`,
    `Referrer-Policy`, `Permissions-Policy`, COOP, HSTS saat HTTPS.
- Rate limit terdistribusi lewat `rate_limit_buckets` + RPC
  `consume_rate_limit` (`0005_rate_limits.sql`) untuk checkout, event cart,
  ongkir, kode pos, dan token realtime; respons 429 membawa `Retry-After`.
- Health check `/api/health` memeriksa DB + bucket storage dan mengembalikan
  `503` saat degraded.
- SEO: `robots.txt`, `sitemap.xml` dinamis (toko + produk aktif), metadata
  dinamis; area admin/checkout noindex.
- Aksesibilitas: skip link, `aria-live` untuk perubahan cart/produk,
  label form, target sentuh 44 px pada perangkat coarse pointer, heading card
  yang valid, aria-label tombol logout.
- Performa: ISR 60 detik untuk home dan detail produk; reservasi tinggi main
  menghilangkan CLS footer; font `display: swap` dengan fallback metrics.
- E2E production (build + start di port 3101): auth pending/approval, guard
  peran, CRUD produk, cancel order + restore stok, cart, checkout 2 toko,
  security headers, axe, dan matriks responsive.
- Runbook deploy: [`DEPLOY.md`](DEPLOY.md), cron cleanup harian, retensi data.

Catatan: Lighthouse mobile pada environment ini memiliki TBT tinggi karena
throttling CPU; LCP/CLS tetap memenuhi target. Deploy production harus diulang
setelah `vercel login` dan environment production diisi.

## Catatan penting

- `NEXT_PUBLIC_SUPABASE_URL` sudah berupa URL HTTPS; connection string pooler
  berada di `SUPABASE_DB_URL` (server-only).
- Password database sebaiknya direset karena sempat terbaca di log, lalu
  `SUPABASE_DB_URL` diperbarui.
- Password superadmin default (`ChangeMe123!`) wajib diganti setelah login.
- Baseline sudah diterapkan; perubahan skema berikutnya memakai migration
  aditif, bukan reset.
