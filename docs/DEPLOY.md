# Deploy & Operasional

Panduan ini untuk deploy marketplace ke Vercel + Supabase. Jalankan migrasi dan
seed lebih dulu, lalu deploy aplikasi.

---

## 1. Prasyarat

- Node.js ≥ 20.9 (disarankan 22/24).
- Project Supabase (Postgres + Storage + Realtime) sudah dibuat.
- Akun Vercel dan akses ke project/environment.
- Kunci API RajaOngkir Komerce (opsional; tanpa kunci, checkout memakai
  `shipping_pending`).
- Domain production (opsional; `NEXT_PUBLIC_APP_URL` wajib HTTPS).

---

## 2. Environment Vercel

Isi di **Project → Settings → Environment Variables**. Gunakan nilai berbeda
untuk Production dan Preview bila perlu.

| Variabel | Wajib | Catatan |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Ya | URL HTTPS production, tanpa trailing slash. Dipakai metadata, CSP, dan HSTS. |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | `https://<project>.supabase.co`, bukan connection string. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Aman di browser; RLS tetap aktif. |
| `SUPABASE_SERVICE_ROLE_KEY` | Ya | **Server-only**. Jangan pernah diberi prefix `NEXT_PUBLIC_`. |
| `ADMIN_JWT_SECRET` | Ya | ≥ 32 byte acak. `openssl rand -base64 32`. Perubahan mencabut sesi & topik realtime. |
| `RAJAONGKIR_SHIPPING_COST_API_KEY` | Opsional | Kunci RajaOngkir Komerce. Tanpa kunci: fallback `shipping_pending`. |
| `RAJAONGKIR_BASE_URL` | Opsional | Default `https://rajaongkir.komerce.id/api/v1`. Alamat lama otomatis dialihkan. |
| `RAJAONGKIR_COURIERS` | Opsional | Kosongkan untuk default 12 kurir (`jne,jnt,sicepat,anteraja,ide,pos,tiki,wahana,lion,sap,spx,ninja`). |
| `CRON_SECRET` | Disarankan | Bearer token untuk `/api/cron/cleanup`. |
| `SUPABASE_DB_URL` | Tidak | Hanya untuk migrasi/integration test lokal; jangan isi di Vercel runtime. |

`vercel.json` mendefinisikan cron harian `/api/cron/cleanup` pukul 03:00 UTC.
Vercel mengirim `Authorization: Bearer $CRON_SECRET`.

---

## 3. Supabase

1. Jalankan migrasi berurutan (SQL Editor atau `psql`):
   `0001_init.sql`, `0002_auth.sql`, `0003_checkout.sql`,
   `0004_order_status.sql`, `0005_rate_limits.sql`.
2. Jalankan `seed.sql` dan `seed-postal-codes.sql`.
3. Pastikan bucket Storage `product-images` ada dan publik untuk baca.
4. Aktifkan Realtime (Broadcast). Aplikasi memakai channel Broadcast; tidak
   memerlukan Postgres Changes.
5. Ganti password superadmin seed `superadmin@miniecommerce.local`
   (`ChangeMe123!`) segera setelah login pertama.
6. Rotasi password database dan perbarui `SUPABASE_DB_URL` lokal bila pernah
   terbuka di log.

Detail reset/migrasi ada di [`SETUP.md`](SETUP.md).

---

## 4. Deploy

### Via Git (disarankan)

1. Hubungkan repository ke project Vercel.
2. Set environment variables Production.
3. Deploy. Vercel menjalankan `npm install` + `npm run build`.
4. Setelah deploy, buka `/api/health`; harus `200` dengan
   `checks.database = "ok"` dan `checks.storage = "ok"`.

### Via CLI

```bash
npx vercel link
npx vercel env pull .env.vercel.local   # opsional, jangan commit
npx vercel --prod
```

Jangan menjalankan deploy production tanpa memastikan environment production
sudah lengkap dan migrasi sudah diterapkan.

### Setelah deploy

- Uji login superadmin, ganti password.
- Daftarkan satu toko uji → approve → atur origin → buat produk.
- Uji cart 2 toko → checkout → pastikan 2 order + 2 link WhatsApp.
- Cek dashboard seller menerima sinyal realtime (badge Live; fallback Polling).
- Cek `/robots.txt`, `/sitemap.xml`, dan header CSP.
- Cek cron: manual `GET /api/cron/cleanup` dengan Bearer `CRON_SECRET`.

---

## 5. Checklist keamanan

- [ ] `SUPABASE_SERVICE_ROLE_KEY` hanya di server/Vercel env, tidak di repo.
- [ ] `ADMIN_JWT_SECRET` acak ≥ 32 byte dan tidak dipakai ulang.
- [ ] Password superadmin seed sudah diganti.
- [ ] RLS aktif dan integration test isolasi hijau.
- [ ] `NEXT_PUBLIC_APP_URL` HTTPS agar HSTS/CSP `upgrade-insecure-requests` aktif.
- [ ] Cookie admin `HttpOnly`, `Secure` (production), `SameSite=Lax`.
- [ ] Rate limit endpoint publik + login aktif.
- [ ] `.env.local`/`.env.vercel.local` tidak pernah di-commit.
- [ ] Backup database Supabase dijadwalkan sebelum go-live.

---

## 6. Rollback

- **Aplikasi:** Vercel → Deployments → pilih deployment sehat → Promote.
- **Database:** migrasi bersifat aditif (`0004`, `0005`). Jangan drop tabel saat
  rollback aplikasi; fungsi baru tidak mengganggu kode lama.
- **Data:** restore dari backup Supabase bila terjadi kerusakan. Uji restore di
  project staging sebelum production.

---

## 7. Observability & batasan

- Health: `/api/health` (DB + Storage; `503` bila degraded).
- Log server: Vercel Functions logs; error broadcast/realtime tidak memblokir
  transaksi.
- Realtime: Broadcast + fallback polling 15 detik. WebSocket putus tidak
  menghentikan checkout.
- RajaOngkir: kegagalan/timeout → `shipping_pending`, seller mengonfirmasi
  ongkir lewat WhatsApp.
- Pembayaran belum otomatis; konfirmasi dilakukan seller via WhatsApp.
- Retensi: auth attempt 90 hari, rate bucket 1 hari, sesi kedaluwarsa 30 hari
  (cron cleanup).

---

## 8. Perintah lokal

```bash
npm run lint
npm run typecheck
npm test
ALLOW_DB_TESTS=1 npm run test:integration
ALLOW_DB_TESTS=1 npm run test:e2e
npm run build && npm run start
```

Integration/E2E memakai database utama dengan prefix data uji + cleanup;
wajib `ALLOW_DB_TESTS=1` dan menolak `NODE_ENV=production`.
