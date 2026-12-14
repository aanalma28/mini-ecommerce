# Setup — Supabase, Environment, dan Layanan Pendukung

Arsitektur final: **satu project Supabase** untuk development/production.
Project test terpisah **tidak digunakan**; integration test memakai data uji
berprefix dan cleanup di database yang sama (lihat §6).

---

## 1. Konfigurasi `.env.local`

**Status: sudah dikonfigurasi** (URL aplikasi HTTPS + pooler terpisah).

Aturan:

1. `NEXT_PUBLIC_SUPABASE_URL` **wajib** URL HTTPS project:
   `https://<project-ref>.supabase.co`
2. Connection string PostgreSQL (session pooler) disimpan di
   `SUPABASE_DB_URL` yang **hanya untuk server**.
3. Jangan pernah memberi prefix `NEXT_PUBLIC_` pada service role key atau
   connection string.

```bash
# .env.local
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
SUPABASE_DB_URL=postgresql://postgres.<project-ref>:...@aws-0-<region>.pooler.supabase.com:5432/postgres
ADMIN_JWT_SECRET=...
RAJAONGKIR_SHIPPING_COST_API_KEY=...
RAJAONGKIR_BASE_URL=https://rajaongkir.komerce.id/api/v1
```

Buat `ADMIN_JWT_SECRET` dengan:

```bash
openssl rand -base64 32
```

> **Aturan keras:** service role key dan `SUPABASE_DB_URL` tidak boleh memakai
> prefix `NEXT_PUBLIC_`, tidak boleh muncul di kode client, dan tidak boleh
> dikirim lewat chat.

> **Keamanan:** password database lama sempat terbaca di log tool. Rotasi
> password di Supabase → Project Settings → Database, lalu perbarui
> `SUPABASE_DB_URL`. Lakukan saat tidak sedang menjalankan migrasi.

---

## 2. Baseline database

**Status: `0001_init.sql`, `0002_auth.sql`, `0003_checkout.sql`,
`0004_order_status.sql`, `0005_rate_limits.sql`, dan `seed.sql` sudah
dijalankan** pada 10 Desember 2026.

Tabel yang ada di schema `public`:

`admins`, `admin_sessions`, `stores`, `categories`, `products`,
`product_images`, `cart_events`, `postal_codes`, `orders`, `order_items`.

View: `v_pos_daily_summary`, `v_product_performance`, `v_cart_insights`,
`v_store_overview`.

Seed: superadmin `superadmin@miniecommerce.local` + 5 kategori.

### Jika perlu reset ulang

> **Peringatan:** semua data di schema `public` akan hilang. Jangan jalankan di
> production berisi data nyata.

Di Supabase → **SQL Editor**, jalankan:

```sql
-- Hapus seluruh objek di schema public (bukan schema auth/storage).
drop schema public cascade;
create schema public;

grant usage on schema public to anon, authenticated, service_role;
grant all on schema public to postgres, service_role;

alter default privileges in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public
  grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public
  grant execute on functions to anon, authenticated, service_role;
```

Lalu jalankan berurutan:

1. [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql)
2. [`supabase/migrations/0002_auth.sql`](../supabase/migrations/0002_auth.sql)
3. [`supabase/migrations/0003_checkout.sql`](../supabase/migrations/0003_checkout.sql)
4. [`supabase/migrations/0004_order_status.sql`](../supabase/migrations/0004_order_status.sql)
5. [`supabase/migrations/0005_rate_limits.sql`](../supabase/migrations/0005_rate_limits.sql)
6. [`supabase/seed.sql`](../supabase/seed.sql)
7. [`supabase/seed-postal-codes.sql`](../supabase/seed-postal-codes.sql)

Jika memakai `psql` dari mesin yang mendukung pooler:

```bash
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 --single-transaction \
  -f supabase/migrations/0001_init.sql \
  -f supabase/migrations/0002_auth.sql \
  -f supabase/migrations/0003_checkout.sql \
  -f supabase/migrations/0004_order_status.sql \
  -f supabase/migrations/0005_rate_limits.sql \
  -f supabase/seed.sql \
  -f supabase/seed-postal-codes.sql
```

### Seed superadmin

| Field | Nilai |
| --- | --- |
| Email | `superadmin@miniecommerce.local` |
| Password | `ChangeMe123!` |
| Role | `superadmin` |

**Segera ubah password** setelah login pertama (Segmen 3/7).

---

## 3. Alur penjual

1. Penjual membuka `/daftar-penjual` dan mengisi data toko + lokasi asal.
2. `register_seller()` membuat:
   - `admins` role `seller`, `is_active = false`
   - `stores` status `pending`
3. Penjual belum bisa login.
4. Superadmin menyetujui lewat dashboard (Segmen 7). Sementara, bisa lewat SQL:

```sql
select public.set_store_status(
  '<store_id>'::uuid,
  'active',
  (select id from public.admins where role = 'superadmin' limit 1)
);
```

5. Setelah `active`, akun penjual diaktifkan dan bisa login.

Untuk menonaktifkan:

```sql
select public.set_store_status('<store_id>'::uuid, 'suspended', '<superadmin_id>'::uuid);
```

---

## 4. RajaOngkir (Segmen 6)

- API key **global** dari `.env.local`:
  `RAJAONGKIR_SHIPPING_COST_API_KEY`.
- Endpoint: **RajaOngkir Komerce** `https://rajaongkir.komerce.id/api/v1`.
  API lama `api.rajaongkir.com` sudah dimatikan; bila `RAJAONGKIR_BASE_URL`
  masih berisi alamat lama, kode otomatis memakai endpoint Komerce.
- **Lokasi asal berbeda per toko**, disimpan di `stores`. Yang dipakai untuk
  ongkir adalah `origin_postal_code`; kode pos di-resolve ke ID destinasi
  Komerce (`/destination/domestic-destination`). `origin_city_id` hanya
  cadangan bila kode pos tidak dikenali.
- Tujuan di-resolve dari kode pos + kelurahan/kecamatan pembeli, lalu tarif
  diambil dari `/calculate/domestic-cost` untuk semua kurir sekaligus.
- `RAJAONGKIR_COURIERS` kosong = default
  `jne,jnt,sicepat,anteraja,ide,pos,tiki,wahana,lion,sap,spx,ninja`.
  Kode yang tidak didukung diabaikan (Komerce menolak seluruh request bila ada
  kode tidak valid).
- Layanan yang tidak relevan untuk paket belanja disaring di server: kirim
  motor, barang berbahaya/berharga, dokumen, JNE SPS, dan truk/kargo untuk
  paket < 10 kg.
- Autocomplete kode pos (`/api/postal-codes`) memakai API yang sama untuk kode
  pos 5 digit; tabel `postal_codes` hanya cadangan.
- Cache: destinasi 24 jam, tarif 10 menit (hemat kuota harian).
- Penjual mengisi lokasi ini lewat dashboard (Segmen 7). Sebelum lengkap,
  toko tidak bisa diaktifkan dan checkout ke toko tersebut diblokir.

Jika API gagal/kuota habis, checkout memakai fallback
`shipping_pending = true` dan ongkir dikonfirmasi penjual via WhatsApp.

---

## 5. Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka <http://localhost:3000>. Cek health:

```bash
curl http://localhost:3000/api/health
```

---

## 6. Integration test tanpa project test

Integration test berjalan di **database utama** dengan aturan ketat:

1. Wajib mengisi `ALLOW_DB_TESTS=1` saat menjalankan test.
2. Test menolak berjalan jika `NODE_ENV=production`.
3. Semua data uji memakai prefix unik, mis. `itest_<run-id>_`.
4. Cleanup dilakukan di `afterAll`; tidak ada `TRUNCATE`/hapus global.
5. Test hanya membuat toko/produk/order milik data uji, tidak menyentuh toko
   nyata.
6. Service role key tetap hanya di server.

```bash
ALLOW_DB_TESTS=1 npm run test:integration
```

Jika `ALLOW_DB_TESTS` tidak diisi, suite integration akan **skip** (bukan gagal).

---

## 7. Checklist

- [x] `NEXT_PUBLIC_SUPABASE_URL` berupa URL HTTPS
- [x] `SUPABASE_DB_URL` berisi connection string pooler (server-only)
- [ ] Password database sudah direset
- [x] `ADMIN_JWT_SECRET` terisi
- [x] `RAJAONGKIR_SHIPPING_COST_API_KEY` terisi
- [x] Schema public bersih sebelum baseline
- [x] `0001_init.sql` berhasil dijalankan
- [x] `0002_auth.sql` berhasil dijalankan
- [x] `0003_checkout.sql` berhasil dijalankan
- [x] `0004_order_status.sql` berhasil dijalankan
- [x] `0005_rate_limits.sql` berhasil dijalankan
- [x] `seed.sql` berhasil dijalankan
- [x] `seed-postal-codes.sql` berhasil dijalankan (38 contoh)
- [x] `store_settings` lama tidak ada; `stores` ada
- [x] 11 tabel + 4 view + 17 policy terverifikasi
- [x] `ALLOW_DB_TESTS=1 npm run test:integration` lolos (16 test)
- [x] Data uji integration dibersihkan (0 sisa)
- [x] `npm run dev` berjalan dan `/api/health` mengembalikan `status: ok`
- [ ] Superadmin bisa login (setelah Segmen 3)
- [ ] Password superadmin default sudah diganti
