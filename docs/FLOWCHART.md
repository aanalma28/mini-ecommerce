# Flowchart & Alur Pikir Sistem — Mini E-Commerce

Dokumen ini menjelaskan alur sistem dari sisi pembeli, server, dan admin. Setiap
diagram tersedia dalam bentuk gambar (folder [`diagrams/`](./diagrams/)) dan
kode Mermaid di bawahnya agar mudah diperbarui.

| # | Diagram | Gambar |
| --- | --- | --- |
| 1 | Arsitektur sistem | [01-arsitektur.png](./diagrams/01-arsitektur.png) |
| 2 | Alur pembeli (guest checkout) | [02-alur-pembeli.png](./diagrams/02-alur-pembeli.png) |
| 3 | Proses checkout di server | [03-checkout-server.png](./diagrams/03-checkout-server.png) |
| 4 | Kode pos & ongkir | [04-ongkir.png](./diagrams/04-ongkir.png) |
| 5 | Dashboard admin real-time | [05-dashboard-realtime.png](./diagrams/05-dashboard-realtime.png) |
| 6 | Registrasi & approval penjual | [06-registrasi-penjual.png](./diagrams/06-registrasi-penjual.png) |
| 7 | Riwayat pesanan pembeli | [07-riwayat-pesanan.png](./diagrams/07-riwayat-pesanan.png) |
| — | ERD (dari [`ERD.md`](./ERD.md)) | [erd.png](./diagrams/erd.png) |

---

## 1. Arsitektur sistem

Satu aplikasi Next.js di Vercel melayani tiga jenis pengguna. Semua akses
database lewat server; browser tidak pernah memegang kunci rahasia.

![Arsitektur sistem](./diagrams/01-arsitektur.png)

```mermaid
flowchart LR
    subgraph U["Pengguna"]
        B["Pembeli<br/>(tanpa login)"]
        A["Penjual & Superadmin<br/>(dashboard, wajib login)"]
    end
    subgraph APP["Vercel"]
        N["Next.js 16<br/>halaman + API"]
    end
    subgraph SB["Supabase"]
        DB[("PostgreSQL")]
        ST["Storage<br/>gambar produk"]
        RT["Realtime<br/>broadcast"]
    end
    subgraph EXT["Layanan luar"]
        RO["RajaOngkir (Komerce)<br/>kode pos & tarif"]
        WA["WhatsApp<br/>penjual"]
    end
    LS[("localStorage<br/>cart & riwayat")]
    B -.-> LS
    B -->|HTTPS| N
    A -->|"cookie JWT"| N
    N -->|"service role"| DB
    N --> ST
    N -->|"sinyal data berubah"| RT
    RT -.->|"refresh otomatis"| A
    N --> RO
    N -->|"link wa.me"| WA
```

## 2. Alur pembeli (guest checkout)

Pembeli tidak membuat akun. Cart disimpan di `localStorage` sehingga tidak
hilang saat refresh, dan boleh berisi produk dari beberapa toko.

![Alur pembeli](./diagrams/02-alur-pembeli.png)

```mermaid
flowchart TD
    A["Buka marketplace"] --> B["Lihat katalog / toko / detail produk"]
    B --> C["Pilih jumlah → Tambah ke keranjang"]
    C --> D[("Simpan ke localStorage<br/>me.cart.v2")]
    D --> E{"Tambah produk lain?"}
    E -->|Ya| B
    E -->|Tidak| F["Keranjang dikelompokkan per toko"]
    F --> G["Checkout langkah 1 dari 3<br/>Nama · email · nomor HP"]
    G --> H["Langkah 2 dari 3<br/>Ketik kode pos 5 digit"]
    H --> I["Pilih kelurahan → alamat terisi otomatis"]
    I --> J["Pilih kurir per toko<br/>(Termurah / Tercepat / filter kurir)"]
    J --> K["Langkah 3 dari 3<br/>Review pesanan & total"]
    K --> L["Buat pesanan"]
    L --> M{"Berhasil?"}
    M -->|"Tidak (stok habis, dll.)"| K
    M -->|Ya| N["Keranjang dikosongkan"]
    N --> O["Halaman invoice<br/>1 pesanan per toko"]
    O --> P["Tombol WhatsApp ke tiap penjual"]
    O --> Q[("Riwayat pesanan<br/>me.orders.v1")]
```

## 3. Proses checkout di server

Server tidak percaya harga atau ongkir dari browser: semuanya dihitung ulang,
lalu seluruh pesanan dibuat dalam **satu transaksi** database.

![Checkout di server](./diagrams/03-checkout-server.png)

```mermaid
flowchart TD
    A["POST /api/checkout"] --> B["Cek origin + rate limit"]
    B --> C["Validasi input (Zod)"]
    C --> D{"checkout_token<br/>sudah pernah dipakai?"}
    D -->|Ya| R["Kembalikan pesanan yang sama<br/>(idempoten, tidak dobel)"]
    D -->|Tidak| E["Ambil produk & toko dari DB"]
    E --> F{"Produk aktif,<br/>milik toko, stok cukup?"}
    F -->|Tidak| X["Tolak dengan pesan jelas"]
    F -->|Ya| G["Hitung berat per toko"]
    G --> H["Hitung ulang ongkir di server<br/>(harga dari browser diabaikan)"]
    H --> I["RPC create_checkout<br/>satu transaksi atomik"]
    I --> J["Buat 1 order per toko<br/>+ kurangi stok"]
    J --> K{"Sukses?"}
    K -->|Tidak| X
    K -->|Ya| L["Broadcast realtime ke<br/>dashboard penjual & superadmin"]
    L --> M["Kirim ringkasan + link WhatsApp"]
```

## 4. Kode pos & ongkir

Satu API key RajaOngkir (Komerce) dipakai untuk dua hal: mengisi alamat dari
kode pos dan menghitung ongkir. Lokasi asal = kode pos toko, tujuan = kode pos
pembeli.

![Kode pos dan ongkir](./diagrams/04-ongkir.png)

```mermaid
flowchart TD
    A["Pembeli ketik kode pos"] --> B{"Sudah 5 digit?"}
    B -->|Belum| A
    B -->|Ya| C["GET /api/postal-codes"]
    C --> D{"Ada di API RajaOngkir?"}
    D -->|Ya| E["Daftar kelurahan seluruh Indonesia"]
    D -->|"Tidak / API gagal"| F["Cari di tabel postal_codes (cadangan)"]
    E --> G["Pembeli pilih kelurahan<br/>→ kecamatan, kota, provinsi terisi"]
    F --> G
    G --> H["POST /api/shipping/rates per toko"]
    H --> I["Kode pos toko & pembeli<br/>→ ID destinasi (cache 24 jam)"]
    I --> J["Total berat = berat produk × qty"]
    J --> K["Satu request tarif untuk 12 kurir"]
    K --> L["Saring layanan tidak relevan:<br/>motor, kargo < 10 kg, dokumen, barang berbahaya"]
    L --> M{"Ada tarif?"}
    M -->|Ya| N["Tampilkan pilihan<br/>termurah terpilih otomatis"]
    M -->|Tidak| O["Ongkir dikonfirmasi penjual<br/>via WhatsApp"]
```

## 5. Dashboard admin real-time

Area admin wajib login. Dashboard berisi ringkasan statistik, grafik, dan tabel
pesanan, dan langsung diperbarui ketika ada transaksi baru.

![Dashboard real-time](./diagrams/05-dashboard-realtime.png)

```mermaid
sequenceDiagram
    autonumber
    actor P as Penjual
    participant D as Dashboard (browser)
    participant S as Server Next.js
    participant R as Supabase Realtime
    actor B as Pembeli
    P->>S: Login email + password
    S-->>P: Cookie JWT (httpOnly)
    D->>S: Minta topik realtime
    S-->>D: Topik rahasia (HMAC) khusus tokonya
    D->>R: Subscribe topik
    B->>S: Checkout pesanan baru
    S->>R: Broadcast sinyal "data berubah" (tanpa data pribadi)
    R-->>D: Sinyal diterima
    D->>S: Ambil data terbaru (dengan JWT)
    S-->>D: Ringkasan, grafik, tabel pesanan
    Note over D: Bila koneksi realtime putus,<br/>dashboard polling tiap 15 detik
```

## 6. Registrasi & approval penjual

![Registrasi penjual](./diagrams/06-registrasi-penjual.png)

```mermaid
flowchart TD
    R["Calon penjual isi form /daftar-penjual"] --> V{"Data valid & unik?"}
    V -->|Tidak| R
    V -->|Ya| P["Akun penjual + toko berstatus pending"]
    P --> W["Belum bisa login"]
    W --> A{"Superadmin menyetujui?"}
    A -->|Tidak| X["Toko ditolak / tetap pending"]
    A -->|Ya| Y["Toko aktif, akun aktif"]
    Y --> L["Penjual login → kelola produk,<br/>pesanan, pengaturan toko"]
```

## 7. Riwayat pesanan pembeli

Tetap tanpa login: perangkat pembeli hanya menyimpan "kunci" pesanan
(`checkout_token`), sedangkan status selalu diambil terbaru dari server.

![Riwayat pesanan](./diagrams/07-riwayat-pesanan.png)

```mermaid
flowchart TD
    A["Checkout berhasil / buka link invoice"] --> B[("Simpan token + ringkasan<br/>ke localStorage")]
    B --> C["Pembeli buka /pesanan"]
    C --> D["Tampilkan data tersimpan dulu"]
    D --> E["POST /api/orders/status<br/>kirim daftar token"]
    E --> F["Server ambil status terbaru<br/>(tanpa nama, HP, alamat)"]
    F --> G["Perbarui tampilan & localStorage"]
    H["Penjual ubah status di admin"] --> I[("Tabel orders")]
    I --> F
    G --> J{"Tab aktif lagi /<br/>60 detik berlalu?"}
    J -->|Ya| E
```
