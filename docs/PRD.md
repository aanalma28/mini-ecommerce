# PRD — Mini E-Commerce Marketplace

| Atribut | Nilai |
| --- | --- |
| Nama produk | Mini E-Commerce (`mini-ecommerce`) |
| Versi dokumen | 2.1 (Marketplace multi-penjual + pembaruan pasca-rilis) |
| Tanggal | 10 Desember 2026 · diperbarui 14 Desember 2026 |
| Pemilik produk | Pemilik platform |
| Status | Terimplementasi & live di [mini-ecommerce-mu-lime.vercel.app](https://mini-ecommerce-mu-lime.vercel.app) |
| Dokumen terkait | [`ERD.md`](./ERD.md) · [`FLOWCHART.md`](./FLOWCHART.md) · [`LOG-PROMPT-AI.md`](./LOG-PROMPT-AI.md) · [`SETUP.md`](./SETUP.md) · [`screenshots/`](./screenshots/README.md) |

---

## 1. Ringkasan Eksekutif

Mini E-Commerce adalah **marketplace multi-penjual** di mana pembeli dapat memesan tanpa registrasi. Setiap penjual memiliki toko sendiri di `/toko/[slug]` dengan katalog, nomor WhatsApp, dan lokasi asal pengiriman sendiri. Pembeli dapat mencampur produk dari beberapa toko dalam satu cart; saat checkout, pesanan **dipecah otomatis per toko** menjadi beberapa order dan beberapa pesan WhatsApp.

Pendaftaran penjual terbuka untuk publik, tetapi toko berstatus **pending** sampai disetujui **superadmin**. Penjual yang sudah aktif mengelola produk, pesanan, pengaturan toko, dan melihat insight cart untuk tokonya sendiri. Superadmin mengelola persetujuan toko dan melihat ringkasan seluruh platform.

**Stack:** Next.js 16 (App Router) · PostgreSQL (Supabase) · Supabase Storage · Supabase Realtime · Vercel · RajaOngkir via Komerce (satu API key global, origin per toko) · WhatsApp `wa.me`.

> **Perubahan dari versi 1.0:** sistem berpindah dari single-tenant (`store_settings` singleton, satu nomor WhatsApp) menjadi marketplace (`stores` per penjual, `store_id` pada produk/order/event, approval superadmin, checkout terpisah per toko).

> **Perubahan versi 2.1 (14 Des 2026, setelah uji di production):**
> 1. **Migrasi RajaOngkir ke Komerce.** Endpoint lama `api.rajaongkir.com` sudah dimatikan sehingga ongkir & autocomplete kode pos gagal. Sekarang memakai `rajaongkir.komerce.id/api/v1`; asal & tujuan di-resolve lewat **kode pos** ke ID destinasi.
> 2. **Kode pos seluruh Indonesia.** Autocomplete wilayah memakai API RajaOngkir sebagai sumber utama; tabel `postal_codes` hanya cadangan.
> 3. **Pilihan ongkir fleksibel.** 12 kurir dalam satu request, layanan tidak relevan disaring (kirim motor, kargo untuk paket < 10 kg, barang berbahaya, dokumen), urutan Termurah/Tercepat, dan filter per kurir.
> 4. **Riwayat pesanan pembeli tanpa login** di `localStorage` (`me.orders.v1`) dengan status yang selalu diambil terbaru dari server.

---

## 2. Latar Belakang & Masalah

Pemilik platform ingin menghadirkan banyak penjual dalam satu etalase, tanpa memaksa pembeli membuat akun. Tantangan utamanya:

1. **Isolasi data antar-penjual** — penjual A tidak boleh melihat produk, pesanan, atau insight penjual B.
2. **Checkout lintas toko** — cart boleh berisi produk dari beberapa toko, tetapi ongkir, nomor WhatsApp, dan pesanan harus mengikuti toko masing-masing.
3. **Lokasi pengiriman berbeda** — setiap penjual punya kota asal sendiri; satu API key RajaOngkir global harus bisa menghitung tarif dari origin masing-masing.
4. **Kualitas penjual** — pendaftaran terbuka berisiko spam, sehingga butuh approval superadmin.
5. **Friksi pembeli** — tanpa login, cart persisten, dan checkout tiga langkah.

---

## 3. Tujuan & Metrik

### 3.1 Tujuan

- Pembeli menyelesaikan pesanan lintas toko dalam **< 3 menit** tanpa akun.
- Penjual dapat mendaftar, disetujui, dan mulai berjualan tanpa bantuan developer.
- Setiap penjual hanya dapat mengakses data tokonya sendiri (isolasi 100%).
- Checkout memecah order dan WhatsApp secara akurat per toko, termasuk ongkir.
- Superadmin dapat menyetujui/menonaktifkan toko dan memantau platform.

### 3.2 Metrik (30 hari pertama)

| Metrik | Definisi | Target |
| --- | --- | --- |
| Seller activation | Toko aktif ÷ pendaftar | ≥ 60% |
| Approval time | Registrasi → disetujui | < 24 jam |
| Checkout completion | Checkout selesai ÷ checkout dimulai | ≥ 55% |
| Cross-store checkout | Checkout dengan ≥ 2 toko | Dipantau |
| Cart persistence | Refresh → cart utuh | 100% |
| Tenant isolation | Kebocoran data antar-toko | 0 |
| Dashboard latency | Order dibuat → KPI penjual berubah | < 3 detik (p95) |

---

## 4. Persona & Peran

| Persona | Kebutuhan | Hak akses |
| --- | --- | --- |
| **Pembeli (guest)** | Jelajah toko/produk, cart lintas toko, checkout cepat | Storefront publik, cart lokal, buat order |
| **Penjual (seller)** | Kelola toko, produk, pesanan, WhatsApp, lokasi ongkir, insight | Dashboard tokonya sendiri |
| **Superadmin** | Setujui/tolak/suspend toko, pantau seluruh platform | Semua toko, produk, pesanan, KPI global |

Satu akun penjual memiliki **satu toko** pada MVP. Dukungan beberapa staf per toko berada di luar ruang lingkup.

---

## 5. Ruang Lingkup

### 5.1 In scope (MVP)

- Marketplace publik: daftar toko aktif, halaman toko `/toko/[slug]`, halaman produk `/toko/[slug]/produk/[productSlug]`, pencarian & filter lintas toko.
- Registrasi penjual publik + approval/suspend oleh superadmin.
- Auth email + password untuk seller dan superadmin, dengan isolasi peran.
- Cart multi-toko persisten di `localStorage`.
- Checkout 3 langkah: identitas, alamat + ongkir per toko, review + kirim WhatsApp per toko.
- CRUD produk per toko + upload gambar.
- Pengaturan toko: profil, nomor WhatsApp, lokasi asal ongkir, ubah password.
- Dashboard POS real-time per toko dan ringkasan platform untuk superadmin.
- Insight cart per toko: produk paling sering ditambahkan, sesi aktif, konversi.

### 5.2 Out of scope (MVP)

- Payment gateway, escrow, komisi platform, payout penjual.
- Akun pembeli, wishlist, ulasan, kupon.
- Varian produk (ukuran/warna), multi-gudang.
- Beberapa staf/admin per toko.
- Notifikasi email otomatis saat approval (dilakukan manual).
- Tracking resi otomatis, integrasi kurir pickup.
- Subdomain per toko (memakai satu domain + slug).

---

## 6. Asumsi & Keputusan

1. Satu domain, toko diakses lewat slug `/toko/[slug]`.
2. Satu API key RajaOngkir global (`RAJAONGKIR_SHIPPING_COST_API_KEY`) dipakai server; **kode pos asal disimpan per toko** dan di-resolve ke ID destinasi Komerce saat menghitung ongkir.
3. Cart boleh berisi produk dari beberapa toko, maksimal **5 toko** dan **20 produk** per checkout.
4. Checkout membuat **satu order per toko** dengan `checkout_token` yang sama.
5. Pesan WhatsApp dibuat per toko dan ditujukan ke nomor WhatsApp toko tersebut.
6. Superadmin awal dibuat lewat seed; akun penjual dibuat lewat registrasi publik.
7. Nomor WhatsApp dan nomor HP dinormalisasi ke format `62...`.
8. Mata uang IDR, zona waktu `Asia/Jakarta`, bahasa Indonesia.
9. `localStorage` bersifat per-perangkat; cart tidak disinkronkan antar-device.
10. Tidak ada data pribadi pembeli di event cart.
11. Ongkir dihitung dari **berat asli** (berat produk × qty, termasuk kemasan); berat volume (P×L×T) belum dihitung.
12. Riwayat pesanan pembeli disimpan per perangkat; `checkout_token` berfungsi sebagai kunci akses invoice.

---

## 7. Arsitektur

```mermaid
flowchart LR
    B["Pembeli"] -->|HTTPS| N["Next.js di Vercel"]
    S["Penjual"] -->|"cookie JWT seller"| N
    SA["Superadmin"] -->|"cookie JWT superadmin"| N
    N -->|"service role (server)"| DB[("Supabase PostgreSQL")]
    N -->|"upload"| ST["Supabase Storage"]
    N -->|"kode pos → ID destinasi + tarif"| RO["RajaOngkir (Komerce)"]
    N -->|"wa.me per toko"| WA["WhatsApp penjual"]
    DB -.->|"Realtime + RLS"| N
```

### 7.1 Isolasi akses

| Lapisan | Aturan |
| --- | --- |
| Route publik | Hanya toko `active` dan produk `active` |
| Dashboard seller | Hanya `store_id` milik JWT |
| Dashboard superadmin | Semua toko, read-only untuk data penjual |
| API seller | Cek `store_id` di server, bukan hanya mengandalkan RLS |
| RLS | Policy per `store_id` + role JWT |
| Service role | Hanya server; tidak pernah ke browser |

### 7.2 Struktur route

```
app/
  (marketplace)/
    page.tsx                         # daftar toko + produk unggulan
    toko/[slug]/page.tsx             # halaman toko
    toko/[slug]/produk/[productSlug]/page.tsx
    cart/page.tsx
    checkout/page.tsx
    checkout/sukses/[checkoutToken]/page.tsx
  daftar-penjual/page.tsx
  admin/
    login/page.tsx
    refresh/page.tsx                 # pemulihan sesi via refresh token
    (protected)/
      layout.tsx                     # guard + shell admin
      dashboard/page.tsx             # seller
      products/page.tsx              # daftar produk seller
      products/new/page.tsx
      products/[id]/edit/page.tsx
      superadmin/page.tsx            # superadmin
  api/
    auth/...
    superadmin/...
proxy.ts                             # guard peran (Next 16)
```

---

## 8. Alur Pengguna

### 8.1 Registrasi & approval penjual

```mermaid
flowchart TD
    R["/daftar-penjual"] --> V{"Data valid & unik?"}
    V -->|Tidak| R
    V -->|Ya| P["Buat admin seller + toko status pending"]
    P --> W["Penjual belum bisa login"]
    W --> A{"Superadmin setujui?"}
    A -->|Tidak| X["Toko ditolak / tetap pending"]
    A -->|Ya| Y["Toko active, akun aktif"]
    Y --> L["Penjual login ke dashboard"]
```

### 8.2 Pembeli lintas toko

```mermaid
flowchart TD
    H["Marketplace / toko"] --> P["Detail produk"]
    P --> C["Tambah ke cart (menyimpan storeId)"]
    C --> Q{"Lanjut belanja?"}
    Q -->|Ya| H
    Q -->|Tidak| K["Cart dikelompokkan per toko"]
    K --> CO["Checkout 3 langkah"]
    CO --> O["1 order per toko + ongkir per origin"]
    O --> WA["Pesan WhatsApp per toko"]
    WA --> S["Halaman sukses/invoice: daftar order & tombol WA"]
    S --> R["Riwayat pesanan (localStorage) + status terbaru dari server"]
```

### 8.3 Checkout tiga langkah

| Langkah | Isi |
| --- | --- |
| 1 dari 3 | Nama, email, nomor HP (3 field, autocomplete) |
| 2 dari 3 | Kode pos → wilayah otomatis; alamat jalan; **grup per toko** dengan pilihan kurir/layanan dan ongkir dari origin masing-masing |
| 3 dari 3 | Review per toko, catatan, subtotal/ongkir/total per toko, grand total, tombol “Buat pesanan & kirim WhatsApp” |

- Progress bar sticky “Langkah X dari 3”.
- Draft disimpan di `sessionStorage` (`me.checkout.v2`).
- Popup WhatsApp tidak dibuka serentak (diblokir browser). Halaman sukses menampilkan satu tombol per order; order pertama boleh dibuka otomatis.
- Jika satu toko gagal validasi (stok, origin belum diatur, toko suspended), seluruh checkout ditolak dengan pesan spesifik per toko.

---

## 9. Kebutuhan Fungsional

Prioritas: **M** Must, **S** Should, **C** Could.

### 9.1 Marketplace publik (MP)

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| MP-01 | Beranda menampilkan toko aktif + produk unggulan lintas toko | M | Hanya toko/produk aktif; layout responsif 1–4 kolom |
| MP-02 | Halaman toko `/toko/[slug]` | M | Profil toko, katalog, kategori; slug tidak ditemukan → 404 |
| MP-03 | Halaman produk `/toko/[slug]/produk/[productSlug]` | M | Harga, stok, deskripsi, galeri, qty; slug unik per toko |
| MP-04 | Pencarian produk & toko | M | Debounce 300 ms; hasil dari toko aktif |
| MP-05 | Filter kategori & toko, urutan harga/terbaru | S | State tercermin di URL |
| MP-06 | Label toko pada kartu produk | M | Nama toko + tautan ke halaman toko |
| MP-07 | Toko suspended/pending tidak dapat diakses publik | M | 404/410, produk ikut tidak tampil |

### 9.2 Cart multi-toko (CRT)

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| CRT-01 | Tambah produk menyimpan `storeId`, `storeSlug`, `storeName` | M | Item sama menambah qty, bukan duplikat |
| CRT-02 | Cart dikelompokkan per toko | M | Subtotal per toko + grand total |
| CRT-03 | Persistensi `localStorage` `me.cart.v2` | M | Refresh/tutup tab → cart utuh; sinkron antar-tab |
| CRT-04 | Maksimal 5 toko & 20 produk per checkout | M | Pesan jelas saat melebihi batas |
| CRT-05 | Validasi stok/status produk & toko | M | Item bermasalah ditandai; checkout diblokir sampai diperbaiki |
| CRT-06 | Hapus item, ubah qty, kosongkan cart | M | Badge total item akurat |
| CRT-07 | Empty state + rekomendasi produk | S | CTA kembali belanja |

### 9.3 Checkout (CHK)

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| CHK-01 | Progress bar “Langkah X dari 3” | M | Sticky, mobile-friendly |
| CHK-02 | Langkah 1: nama, email, HP | M | 3 field, autocomplete, validasi format |
| CHK-03 | Langkah 2: autocomplete wilayah via kode pos | M | Kode pos 5 digit → kelurahan/kecamatan/kota/provinsi terisi untuk **seluruh Indonesia** (API RajaOngkir; tabel `postal_codes` sebagai cadangan) |
| CHK-04 | Ongkir per toko berdasarkan origin masing-masing | M | Berat dihitung per toko; kurir/layanan dapat dipilih per toko |
| CHK-14 | Pilihan ongkir fleksibel | S | 12 kurir; layanan motor/kargo/dokumen/barang berbahaya disaring; urut Termurah/Tercepat; filter per kurir; label Termurah & Tercepat; termurah terpilih otomatis |
| CHK-05 | Fallback ongkir gagal | M | Opsi “dikonfirmasi penjual”; order `shipping_pending` |
| CHK-06 | Langkah 3: review per toko + grand total | M | Rincian item, subtotal, ongkir, total benar |
| CHK-07 | Buat N order dengan satu `checkout_token` | M | Atomik: semua order dibuat atau tidak sama sekali |
| CHK-08 | Idempotensi | M | `(checkout_token, store_id)` unik; retry tidak menggandakan order |
| CHK-09 | Link WhatsApp per toko | M | Pesan memuat nomor order, item, alamat, ongkir, total toko |
| CHK-10 | Halaman sukses multi-order | M | Daftar order + tombol “Buka WhatsApp” per toko |
| CHK-11 | Draft checkout bertahan saat refresh | S | `sessionStorage`, dibersihkan setelah sukses |
| CHK-12 | Stok dikurangi saat order dibuat | M | Atomik; dikembalikan saat order `cancelled` |
| CHK-13 | Toko tanpa origin aktif tidak bisa checkout | M | Pesan “Penjual belum mengatur lokasi pengiriman” |

### 9.4 Auth, registrasi, approval (AUT)

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| AUT-01 | Registrasi penjual publik | M | Nama, email, password, nama toko, WhatsApp, kode pos asal |
| AUT-02 | Toko baru berstatus `pending`, akun nonaktif | M | Login ditolak dengan pesan “menunggu persetujuan” |
| AUT-03 | Superadmin menyetujui/menolak/suspend toko | M | Perubahan status + `approved_at/by`; akun ikut aktif/nonaktif |
| AUT-04 | Login email + password (bcrypt) | M | Cost ≥ 12; pesan error generik |
| AUT-05 | JWT httpOnly + refresh rotation | M | Access 15 menit, refresh 7 hari; sesi bisa dicabut |
| AUT-06 | Proxy per peran (Next 16) | M | Seller tidak bisa membuka route superadmin, dan sebaliknya |
| AUT-07 | Rate limit & lockout login | M | 5 percobaan/15 menit per IP+email |
| AUT-08 | Logout & ubah password | M | Ubah password mencabut sesi lain |
| AUT-09 | CSRF protection | M | Cek Origin/Referer + SameSite |

### 9.5 Dashboard penjual (DSH)

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| DSH-01 | KPI toko: pendapatan, order, item, AOV | M | Hanya data `store_id` sendiri |
| DSH-02 | Grafik per jam & tren 7/30 hari | M | Zona waktu WIB |
| DSH-03 | Pesanan terbaru + ubah status | M | Hanya order toko sendiri |
| DSH-04 | Stok rendah sesuai ambang toko | M | Ambang dari `stores.low_stock_threshold` |
| DSH-05 | Realtime order/produk/cart | M | < 3 detik; indikator koneksi |
| DSH-06 | Fallback polling 15 detik | M | Aktif otomatis saat Realtime putus |
| DSH-07 | Top produk & share kategori | S | Top 5 |
| DSH-08 | Filter tanggal | S | Hari ini, 7/30 hari, kustom |

### 9.6 Superadmin (SUP)

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| SUP-01 | Daftar toko: pending/active/suspended | M | Filter status, pencarian nama |
| SUP-02 | Setujui/tolak/suspend toko | M | Aksi tercatat; seller langsung kehilangan akses saat suspend |
| SUP-03 | KPI platform: total toko, order, pendapatan, AOV | M | Agregat semua toko |
| SUP-04 | Daftar pesanan lintas toko | S | Filter toko/status/tanggal |
| SUP-05 | Melihat katalog semua toko | S | Read-only |
| SUP-06 | Tidak dapat mengubah produk/pesanan penjual | M | Hanya aksi platform (approval/suspend) |

### 9.7 CRUD produk (PRD)

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| PRD-01 | Daftar produk milik toko sendiri | M | Cari/filter/pagination |
| PRD-02 | Tambah/edit produk | M | Nama, slug unik per toko, kategori, deskripsi, harga, harga coret, stok, berat, status, gambar |
| PRD-03 | Upload gambar | M | JPG/PNG/WebP ≤ 2 MB, bucket `product-images`, maks. 5 gambar/produk |
| PRD-04 | Arsipkan produk | M | Tidak hard delete jika sudah dipesan |
| PRD-05 | Validasi input | M | Harga/stok/berat ≥ 0; error per field |
| PRD-06 | Produk toko lain tidak bisa diakses | M | 404/403 pada API & UI |

### 9.8 Pengaturan toko (SET)

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| SET-01 | Profil toko: nama, slug, tagline, deskripsi, logo | M | Slug unik; perubahan tercermin di storefront |
| SET-02 | Nomor WhatsApp tujuan checkout | M | Normalisasi `62...`; preview `wa.me` |
| SET-03 | Lokasi asal pengiriman | M | Kode pos + kota/provinsi wajib sebelum toko aktif; `origin_city_id` RajaOngkir boleh diisi saat modul ongkir |
| SET-04 | Ambang stok rendah | S | Default 5 |
| SET-05 | Ubah password | M | Wajib password lama |

### 9.9 Insight cart (INS)

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| INS-01 | Catat event cart per toko | M | `store_id`, `session_id`, `product_id`, tipe event |
| INS-02 | Produk paling sering ditambahkan | M | 24 jam/7 hari, per toko |
| INS-03 | Sesi aktif & konversi add → order | S | Per toko |
| INS-04 | Feed aktivitas realtime | S | 20 event terakhir, di-throttle |
| INS-05 | Superadmin melihat insight agregat | S | Tanpa PII, lintas toko |
| INS-06 | Privasi & retensi | M | Tanpa nama/email/HP; retensi 90 hari |

### 9.10 Realtime (RT)

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| RT-01 | Topik broadcast per toko + platform | M | Topik HMAC; seller hanya menerima topik tokonya; payload non-sensitif |
| RT-02 | Sinyal perubahan order, produk, cart, status toko | M | Client refetch API ber-JWT setelah debounce |
| RT-03 | Indikator koneksi & reconnect | M | Backoff maks. 30 detik |
| RT-04 | Fallback polling | M | 15 detik |

### 9.11 Riwayat pesanan pembeli (ORD)

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| ORD-01 | Halaman `/pesanan` tanpa login | M | Daftar checkout terbaru dulu: tanggal, toko, nomor order, barang, total, status |
| ORD-02 | Disimpan di `localStorage` `me.orders.v1` | M | Hanya token + ringkasan; maks. 50 checkout; data rusak diabaikan |
| ORD-03 | Status selalu dari server | M | `POST /api/orders/status` saat halaman dibuka, tab kembali aktif, tiap 60 detik, dan tombol “Perbarui status” |
| ORD-04 | Invoice otomatis tercatat | M | Membuka `/checkout/sukses/[token]` menambah checkout ke riwayat (termasuk dari perangkat lain) |
| ORD-05 | Privasi | M | API status tidak mengembalikan nama/HP/alamat; validasi UUID; rate limit 30/menit |
| ORD-06 | Hapus dari riwayat | S | Konfirmasi; hanya menghapus dari perangkat, pesanan di server tetap |

---

## 10. State di Browser

| Kunci | Media | Isi | Masa hidup |
| --- | --- | --- | --- |
| `me.cart.v2` | localStorage | Item + `storeId`, `storeSlug`, `storeName` | Sampai checkout sukses/dihapus |
| `me.session.v1` | localStorage | UUID anonim untuk event cart | 1 tahun |
| `me.orders.v1` | localStorage | Riwayat pesanan: `checkoutToken` + ringkasan (status disegarkan dari server) | Sampai dihapus pembeli (maks. 50) |
| `me.checkout.v2` | sessionStorage | Draft identitas, alamat, pilihan ongkir per toko | Sesi tab |
| `me.theme` | localStorage | Preferensi tema (opsional) | Persisten |

**Cart v2** wajib memvalidasi `storeId`, status toko, status produk, dan stok saat dimuat. Item dari toko yang di-suspend ditandai dan tidak dihitung.

---

## 11. Kebutuhan Non-Fungsional

### 11.1 Responsive

Mobile 360–639 px (1 kolom, CTA sticky, grup toko dapat dilipat), tablet 640–1023 px, desktop ≥ 1024 px. Tidak boleh ada horizontal scroll.

### 11.2 Performa

- LCP < 2,5 s, CLS < 0,1, INP < 200 ms.
- Katalog toko di-cache/ISR ≤ 60 detik; dashboard & checkout selalu dinamis.
- Query wajib memakai index `store_id`.
- Realtime maksimal 1 koneksi per tab.

### 11.3 Keamanan & isolasi tenant

- RLS aktif di semua tabel; policy memakai `store_id` dari JWT.
- Setiap API seller memeriksa kepemilikan `store_id` di server (defense in depth).
- `service_role` hanya server.
- bcrypt cost ≥ 12; JWT HS256, access 15 menit, refresh 7 hari.
- Cookie `HttpOnly`, `Secure`, `SameSite=Lax`.
- Validasi Zod, sanitasi deskripsi, rate limit order/login/event/ongkir.
- Upload dibatasi MIME, ukuran, dan kuota per toko.
- Log akses lintas-tenant dianggap insiden kritis.

### 11.4 Reliabilitas

- Error boundary, fallback ongkir, reconnect realtime, polling.
- Health check `/api/health` memeriksa DB + storage.
- Uptime target 99,5%.

### 11.5 Aksesibilitas & SEO

- WCAG 2.1 AA, target sentuh ≥ 44 px, `aria-live` untuk cart/toast.
- Metadata toko & produk dinamis, `sitemap.xml` per toko, `robots.txt`.
- `/admin/*` dan `/daftar-penjual` → `noindex`.

---

## 12. API Contract (ringkas)

| Method | Endpoint | Auth | Deskripsi |
| --- | --- | --- | --- |
| GET | `/api/stores` | Publik | Daftar toko aktif |
| GET | `/api/stores/[slug]` | Publik | Profil + produk toko |
| GET | `/api/products` | Publik | Cari produk lintas toko (`store`, `q`, `category`) |
| GET | `/api/products/[storeSlug]/[productSlug]` | Publik | Detail produk |
| POST | `/api/seller/register` | Publik (rate limited) | Registrasi penjual + toko pending |
| POST | `/api/cart-events` | Publik | Event cart anonim (`storeId`) |
| GET | `/api/postal-codes?q=` | Publik | Autocomplete wilayah |
| POST | `/api/shipping/rates` | Publik | Tarif per toko (origin toko) |
| POST | `/api/checkout` | Publik | Buat N order atomik + link WhatsApp |
| POST | `/api/orders/status` | Publik (token, rate limited) | Status & ringkasan terbaru untuk riwayat pembeli (tanpa PII) |
| GET | `/api/checkout/[token]` | Publik (token) | Ringkasan order untuk halaman sukses |
| POST | `/api/admin/auth/login` | Publik | Login seller/superadmin |
| POST | `/api/admin/auth/refresh` | Cookie | Rotasi sesi |
| POST | `/api/admin/auth/logout` | Auth | Cabut sesi |
| GET | `/api/admin/me` | Auth | Profil + role + store |
| GET/POST | `/api/seller/products` | Seller | CRUD produk toko sendiri |
| GET/PATCH/DELETE | `/api/seller/products/[id]` | Seller | Detail/ubah/arsipkan |
| POST | `/api/seller/products/[id]/images` | Seller | Upload gambar |
| GET | `/api/seller/orders` | Seller | Order toko sendiri |
| PATCH | `/api/seller/orders/[id]` | Seller | Ubah status |
| GET/PUT | `/api/seller/settings` | Seller | Profil toko + WhatsApp + origin |
| POST | `/api/seller/settings/password` | Seller | Ubah password |
| GET | `/api/seller/dashboard/summary` | Seller | KPI/grafik/tabel toko |
| GET | `/api/seller/insights` | Seller | Insight cart toko |
| GET | `/api/superadmin/stores` | Superadmin | Semua toko + status |
| PATCH | `/api/superadmin/stores/[id]` | Superadmin | Approve/suspend |
| GET | `/api/superadmin/dashboard` | Superadmin | KPI platform |
| GET | `/api/superadmin/orders` | Superadmin | Order lintas toko |
| POST | `/api/admin/realtime-token` | Auth | Token Realtime sesuai role/store |
| GET | `/api/health` | Publik | Status layanan |

Semua API seller/superadmin wajib memeriksa role dan `store_id` di server. Error standar:

```json
{ "error": { "code": "FORBIDDEN", "message": "Anda tidak memiliki akses ke toko ini" } }
```

---

## 13. Realtime & JWT

- **Transport:** Supabase Realtime **Broadcast**, bukan Postgres Changes.
  Alasannya: auth aplikasi bersifat custom (bcrypt + JWT sendiri), sedangkan
  Postgres Changes membutuhkan JWT yang dikenali Supabase. Broadcast tidak
  memerlukan itu.
- **Topik:** `HMAC-SHA256(ADMIN_JWT_SECRET, "store:<store_id>")` untuk seller
  dan `HMAC(..., "platform")` untuk superadmin. Topik tidak dapat ditebak.
- **Token topik:** client meminta topik lewat `/api/admin/realtime-token`
  setelah terautentikasi; endpoint mengembalikan topik sesuai role dan
  `store_id`.
- **Pengirim event:** server (service role) mengirim broadcast setelah mutasi:
  order dibuat, status order berubah, stok produk berubah, event cart masuk,
  atau status toko berubah.
- **Payload:** hanya sinyal/agregat non-sensitif, mis.
  `{ type: "orders_changed", storeId, at }`. Tidak ada nama, email, HP, atau
  isi pesanan.
- **Konsumsi:** client melakukan debounce 500 ms lalu memanggil API dashboard
  yang ber-JWT untuk mengambil data terbaru. Dengan begitu otorisasi data tetap
  di server, bukan di channel.
- **Keamanan:** topik berbasis HMAC + payload non-sensitif; rate limit endpoint
  token. Private channel dengan Supabase Third-Party Auth berada di luar MVP.
- **Fallback:** polling 15 detik saat `CHANNEL_ERROR`/`TIMED_OUT`, plus indikator
  koneksi.
- **RLS** tetap aktif sebagai pertahanan berlapis jika ada akses langsung ke
  database, tetapi bukan mekanisme utama realtime.

---

## 14. Kriteria Penerimaan End-to-End

1. **Registrasi:** daftar penjual baru → toko `pending` → login ditolak → superadmin approve → login berhasil.
2. **Isolasi:** seller A tidak bisa membaca/mengubah produk, order, settings, atau insight seller B (UI + API + RLS).
3. **Suspend:** superadmin suspend toko → storefront 404 → seller tidak bisa login.
4. **Cart:** produk dari 2 toko masuk cart → refresh → tetap utuh dan terkelompok.
5. **Checkout split:** checkout 2 toko → 2 order, 2 nomor order, 2 link WhatsApp, ongkir sesuai origin masing-masing.
6. **Idempotensi:** retry checkout dengan token sama → tidak ada order ganda.
7. **Ongkir gagal:** API error → fallback `shipping_pending` per toko.
8. **Stok:** stok berubah saat cart terbuka → checkout menolak dengan pesan per toko.
9. **Realtime:** order baru → dashboard seller yang tepat berubah < 3 detik; seller lain tidak menerima.
10. **Superadmin:** melihat KPI semua toko dan daftar toko pending.
11. **Responsive:** semua halaman lolos 360 px tanpa scroll horizontal.

---

## 15. Rencana Rilis

| Segmen | Cakupan | Status |
| --- | --- | --- |
| S1 | Fondasi & tooling | Selesai |
| S2 | Baseline marketplace + data layer | Selesai |
| S3 | Auth seller/superadmin + registrasi + approval | Selesai |
| S4 | CRUD produk + upload | Selesai |
| S5 | Storefront marketplace + cart multi-toko | Selesai |
| S6 | Checkout split + ongkir per toko + WhatsApp | Selesai |
| S7 | Pengaturan toko + manajemen toko superadmin | Selesai |
| S8 | Dashboard seller/superadmin + insight + realtime | Selesai |
| S9 | Hardening, E2E, deploy | Selesai; live di Vercel + CI GitHub Actions |
| S10 | Pasca-rilis: migrasi RajaOngkir Komerce, ongkir fleksibel, riwayat pesanan | Selesai |

---

## 16. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Kebocoran data antar-toko | Fatal | RLS + cek `store_id` server + test isolasi wajib |
| Checkout multi-toko tidak atomik | Order parsial | RPC transaksi dengan `checkout_token` |
| Popup WhatsApp diblokir | Pesan tidak terkirim | Halaman sukses dengan tombol per order |
| Origin toko belum diatur | Ongkir gagal | Blokir aktivasi/checkout sampai origin lengkap |
| API ongkir global dipakai bersama | Rate limit | Cache 10 menit + rate limit + fallback |
| Spam registrasi penjual | Kualitas turun | Approval superadmin + rate limit + validasi |
| Toko suspended masih punya order | Kebingungan | Order existing tetap bisa diselesaikan; storefront disembunyikan |
| Slug toko/produk bentrok | URL rusak | Unik global untuk toko; unik per toko untuk produk |
| Stok oversell | Komplain | Update stok atomik saat order dibuat |
| API pihak ketiga berubah/dimatikan (terjadi: RajaOngkir lama mati) | Ongkir gagal | Fallback `shipping_pending`; URL lama otomatis dialihkan + peringatan di log; cache hasil |
| Kuota harian API ongkir habis | Ongkir & kode pos gagal | Cache destinasi 24 jam & tarif 10 menit; cari kode pos hanya saat 5 digit; fallback tabel `postal_codes` |
| Riwayat pesanan hilang (data browser dihapus/ganti HP) | Pembeli kehilangan daftar | Pesanan tetap di server; invoice bisa dibuka lagi dari link di WhatsApp |
| Berat volume tidak dihitung | Ongkir checkout < tagihan kurir | Penjual mengisi berat termasuk kemasan; rencana input P×L×T |

---

## 17. Glosarium

| Istilah | Arti |
| --- | --- |
| Store | Toko milik satu penjual |
| Seller | Admin dengan role `seller`, pemilik satu toko |
| Superadmin | Admin platform yang menyetujui/menonaktifkan toko |
| Checkout token | UUID satu kali checkout; dipakai untuk idempotensi per toko |
| Origin | Kota/kode pos asal pengiriman milik toko |
| Split checkout | Satu checkout menghasilkan beberapa order per toko |

---

## 18. Log Keputusan

| # | Keputusan | Alasan |
| --- | --- | --- |
| D1 | Marketplace multi-penjual, toko per slug | Banyak penjual dalam satu platform |
| D2 | Cart lintas toko, checkout dipecah per toko | Fleksibilitas pembeli; ongkir & WA per toko |
| D3 | Registrasi publik + approval superadmin | Menjaga kualitas penjual |
| D4 | Satu API key RajaOngkir global, origin per toko | Sesuai kredensial yang tersedia |
| D5 | Reset + squash baseline | Skema single-tenant diganti total |
| D6 | Integration test memakai data uji + cleanup di DB utama | Project test dibatalkan |
| D7 | Realtime memakai Supabase Realtime | Vercel tidak mendukung Socket.IO server persisten |
| D8 | Migrasi ke RajaOngkir Komerce; lokasi di-resolve via kode pos | API lama dimatikan; ID kota lama tidak kompatibel |
| D9 | Kode pos dari API dulu, tabel lokal sebagai cadangan | Data lokal hanya contoh; API mencakup seluruh Indonesia |
| D10 | Saring layanan ongkir di server | Opsi motor/kargo Rp440 rb–1,6 jt membingungkan untuk paket ringan |
| D11 | Riwayat pesanan di `localStorage`, status dari server via `checkout_token` | Tetap tanpa login; status selalu akurat |

---

## 19. Pertanyaan Terbuka

1. ~~Paket RajaOngkir yang dipakai (`starter`/`basic`/`pro`).~~ **Diputuskan:** API lama dimatikan; memakai RajaOngkir Komerce dengan ID destinasi tingkat kelurahan yang di-resolve dari kode pos.
4. Perlukah input ukuran paket (P×L×T) agar berat volume ikut dihitung?
2. Apakah superadmin boleh mengubah produk penjual, atau hanya read-only + suspend.
3. ~~Kebijakan stok: saat ini direncanakan potong saat order dibuat dan kembalikan saat `cancelled`.~~ **Diputuskan:** stok dipotong atomik di `create_checkout` dan dikembalikan sekali saat `cancelled` lewat `set_order_status`; order batal tidak dapat diaktifkan kembali.
