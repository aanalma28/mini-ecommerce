# Status Segmen

Pengembangan dilakukan per segmen. Segmen berikutnya **hanya dimulai** setelah
segmen sebelumnya lolos review dan seluruh test.

## Rencana revisi (marketplace multi-penjual)

| # | Segmen | Status | Gate |
| --- | --- | --- | --- |
| S1 | Fondasi & tooling | Selesai | `lint`, `typecheck`, `test`, `build` |
| S2 | Baseline marketplace + data layer | **Selesai — menunggu review** | Migrasi + integration test |
| S3 | Auth seller/superadmin + registrasi + approval | Belum mulai | Unit + integration auth & isolasi |
| S4 | CRUD produk per toko + upload | Belum mulai | Unit + integration CRUD |
| S5 | Storefront marketplace + cart multi-toko | Belum mulai | Unit + E2E persistensi cart |
| S6 | Checkout split + ongkir per toko + WhatsApp | Belum mulai | Unit + integration + E2E |
| S7 | Pengaturan toko + manajemen toko superadmin | Belum mulai | Unit + integration |
| S8 | Dashboard seller/superadmin + insight + realtime | Belum mulai | Unit + integration + realtime |
| S9 | Hardening & deploy | Belum mulai | Full E2E + a11y + deploy |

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

**Berikutnya (S3):** auth seller/superadmin, registrasi, approval, dan
middleware per peran.

## Catatan penting

- `NEXT_PUBLIC_SUPABASE_URL` sudah berupa URL HTTPS; connection string pooler
  berada di `SUPABASE_DB_URL` (server-only).
- Password database sebaiknya direset karena sempat terbaca di log, lalu
  `SUPABASE_DB_URL` diperbarui.
- Password superadmin default (`ChangeMe123!`) wajib diganti setelah login.
- Baseline sudah diterapkan; perubahan skema berikutnya memakai migration
  aditif, bukan reset.
