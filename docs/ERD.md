# ERD — Mini E-Commerce Marketplace

| Atribut | Nilai |
| --- | --- |
| Versi | 2.0 (Marketplace multi-penjual) |
| Tanggal | 10 Desember 2026 · diperbarui 14 Desember 2026 |
| Database | PostgreSQL 15+ (Supabase) |
| Dokumen terkait | [`docs/PRD.md`](./PRD.md) · [`docs/SETUP.md`](./SETUP.md) |
| Source of truth SQL | [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql) |

---

## 1. Prinsip Desain Data

1. **Satu penjual, satu toko.** `stores.owner_id` unik dan merujuk ke `admins.id`.
2. **Isolasi lewat `store_id`.** Produk, pesanan, dan event cart selalu membawa `store_id`; RLS memfilter berdasarkan klaim JWT.
3. **Cart tidak masuk database.** Cart hidup di `localStorage`; database hanya menyimpan event anonim untuk insight. Riwayat pesanan pembeli juga di `localStorage` (`me.orders.v1`, hanya `checkout_token` + ringkasan); status diambil dari tabel `orders` lewat `checkout_token`, jadi tidak ada tabel baru.
4. **Checkout dipecah per toko.** Satu `checkout_token` dapat menghasilkan beberapa order, satu per toko, dengan `UNIQUE (checkout_token, store_id)` untuk idempotensi.
5. **Snapshot order.** `order_items` menyimpan nama, SKU, dan harga saat transaksi.
6. **Soft delete produk.** Produk yang sudah dipesan diarsipkan, bukan dihapus permanen.
7. **Uang memakai `numeric`**, waktu memakai `timestamptz` (ditampilkan WIB).
8. **Approval toko.** Toko baru `pending`; superadmin mengubah status dan mengaktifkan akun pemilik.
9. **Satu API key RajaOngkir global**, tetapi origin (`origin_city`, `origin_postal_code`) disimpan per toko. Ongkir memakai `origin_postal_code` yang di-resolve ke ID destinasi RajaOngkir Komerce; `origin_city_id` hanya cadangan.
10. **RLS aktif.** Operasi tulis dari aplikasi memakai `service_role` di server; Realtime memakai JWT admin dengan `store_id`.

---

## 2. Diagram ERD (Mermaid)

```mermaid
erDiagram
    ADMINS ||--o{ ADMIN_SESSIONS : "memiliki sesi"
    ADMINS ||--o| STORES : "memiliki toko"
    ADMINS ||--o{ STORES : "menyetujui"
    CATEGORIES ||--o{ PRODUCTS : "mengelompokkan"
    STORES ||--o{ PRODUCTS : "menjual"
    STORES ||--o{ ORDERS : "menerima"
    STORES ||--o{ CART_EVENTS : "mencatat"
    PRODUCTS ||--o{ PRODUCT_IMAGES : "memiliki gambar"
    PRODUCTS ||--o{ CART_EVENTS : "dicatat pada"
    PRODUCTS ||--o{ ORDER_ITEMS : "dipesan sebagai"
    ORDERS ||--|{ ORDER_ITEMS : "berisi"

    ADMINS {
        uuid id PK
        citext email UK
        text password_hash
        text full_name
        admin_role role
        boolean is_active
        timestamptz last_login_at
        timestamptz created_at
        timestamptz updated_at
    }

    ADMIN_SESSIONS {
        uuid id PK
        uuid admin_id FK
        text token_hash UK
        text user_agent
        inet ip
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }

    STORES {
        uuid id PK
        uuid owner_id FK "unik, satu toko per seller"
        text name
        text slug UK
        text tagline
        text description
        text logo_url
        text whatsapp_number
        citext contact_email
        text origin_address
        varchar origin_postal_code
        text origin_city
        text origin_city_id
        text origin_province
        char currency
        integer low_stock_threshold
        store_status status
        text rejection_reason
        timestamptz approved_at
        uuid approved_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    CATEGORIES {
        uuid id PK
        text name UK
        text slug UK
        integer sort_order
        timestamptz created_at
    }

    PRODUCTS {
        uuid id PK
        uuid store_id FK
        uuid category_id FK
        text name
        text slug "unik per toko"
        text sku "unik per toko"
        text description
        numeric price
        numeric compare_at_price
        integer stock
        integer weight_grams
        product_status status
        boolean is_featured
        timestamptz created_at
        timestamptz updated_at
    }

    PRODUCT_IMAGES {
        uuid id PK
        uuid product_id FK
        text url
        text storage_path
        text alt_text
        boolean is_primary
        integer sort_order
        timestamptz created_at
    }

    CART_EVENTS {
        bigint id PK
        uuid store_id FK
        text session_id
        uuid product_id FK
        cart_event_type event_type
        integer quantity
        numeric unit_price
        text referrer
        timestamptz created_at
    }

    POSTAL_CODES {
        bigint id PK
        varchar postal_code
        text village
        text district
        text city
        text province
        text city_id
    }

    ORDERS {
        uuid id PK
        uuid store_id FK
        text order_number UK
        uuid checkout_token "unik per toko"
        text session_id
        text customer_name
        citext customer_email
        text customer_phone
        varchar postal_code
        text address_line
        text village
        text district
        text city
        text province
        text notes
        text shipping_courier
        text shipping_service
        text shipping_etd
        numeric shipping_cost
        boolean shipping_pending
        numeric subtotal
        numeric total
        order_status status
        timestamptz created_at
        timestamptz updated_at
        timestamptz completed_at
    }

    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        text product_name
        text product_sku
        numeric unit_price
        integer quantity
        numeric line_total
        timestamptz created_at
    }
```

### 2.1 Relasi & kardinalitas

| Relasi | Kardinalitas | Aturan hapus |
| --- | --- | --- |
| `admins` → `admin_sessions` | 1 : N | cascade |
| `admins` → `stores` (owner) | 1 : 0..1 | cascade |
| `admins` → `stores` (approver) | 1 : N | set null |
| `categories` → `products` | 1 : N (opsional) | set null |
| `stores` → `products` | 1 : N | cascade |
| `stores` → `orders` | 1 : N | restrict |
| `stores` → `cart_events` | 1 : N | cascade |
| `products` → `product_images` | 1 : N | cascade |
| `products` → `cart_events` | 1 : N | set null |
| `orders` → `order_items` | 1 : N (min. 1) | cascade |
| `products` → `order_items` | 1 : N | set null |

> `orders.postal_code` bersifat relasi logis ke `postal_codes` (bukan FK), karena satu kode pos bisa mencakup beberapa kelurahan. Wilayah disalin ke order sebagai snapshot.

---

## 3. Kamus Tabel

### 3.1 `admins`

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `email` | citext | no | — | Unik |
| `password_hash` | text | no | — | bcrypt cost ≥ 12 |
| `full_name` | text | no | — | Nama penanggung jawab |
| `role` | admin_role | no | `seller` | `superadmin` / `seller` |
| `is_active` | boolean | no | `false` | Seller pending tidak bisa login |
| `last_login_at` | timestamptz | yes | — | Audit |
| `created_at` / `updated_at` | timestamptz | no | `now()` | — |

### 3.2 `admin_sessions`

| Kolom | Tipe | Null | Keterangan |
| --- | --- | --- | --- |
| `id` | uuid | no | PK |
| `admin_id` | uuid | no | FK → `admins.id`, cascade |
| `token_hash` | text | no | Hash SHA-256 refresh token |
| `user_agent` | text | yes | Info perangkat |
| `ip` | inet | yes | Audit |
| `expires_at` | timestamptz | no | Masa berlaku refresh |
| `revoked_at` | timestamptz | yes | Logout/ubah password |
| `created_at` | timestamptz | no | — |

### 3.3 `stores`

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `owner_id` | uuid | no | — | FK → `admins.id`, **unik** |
| `name` | text | no | — | Nama toko |
| `slug` | text | no | — | Unik global, `^[a-z0-9-]+$` |
| `tagline` / `description` | text | yes | — | Profil toko |
| `logo_url` | text | yes | — | Supabase Storage |
| `whatsapp_number` | text | no | — | `^62[0-9]{8,15}$` |
| `contact_email` | citext | yes | — | Email publik |
| `origin_address` | text | yes | — | Alamat asal |
| `origin_postal_code` | varchar(5) | yes | — | 5 digit |
| `origin_city` | text | yes | — | Kota asal |
| `origin_city_id` | text | yes | — | ID destinasi RajaOngkir |
| `origin_province` | text | yes | — | Provinsi asal |
| `currency` | char(3) | no | `IDR` | — |
| `low_stock_threshold` | integer | no | `5` | ≥ 0 |
| `status` | store_status | no | `pending` | `pending`/`active`/`suspended` |
| `rejection_reason` | text | yes | — | Alasan penolakan |
| `approved_at` | timestamptz | yes | — | Waktu approval |
| `approved_by` | uuid | yes | — | FK → `admins.id` |
| `created_at` / `updated_at` | timestamptz | no | `now()` | — |

**Constraint penting:** toko tidak bisa `active` jika `origin_city` atau `origin_postal_code` kosong. `origin_city_id` boleh diisi belakangan.

### 3.4 `categories`

| Kolom | Tipe | Null | Keterangan |
| --- | --- | --- | --- |
| `id` | uuid | no | PK |
| `name` | text | no | Unik |
| `slug` | text | no | Unik |
| `sort_order` | integer | no | Default 0 |
| `created_at` | timestamptz | no | — |

### 3.5 `products`

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `store_id` | uuid | no | — | FK → `stores.id`, cascade |
| `category_id` | uuid | yes | — | FK → `categories.id` |
| `name` | text | no | — | — |
| `slug` | text | no | — | **Unik per `store_id`** |
| `sku` | text | yes | — | Unik per toko (partial index) |
| `description` | text | yes | — | Disanitasi |
| `price` | numeric(14,2) | no | — | ≥ 0 |
| `compare_at_price` | numeric(14,2) | yes | — | — |
| `stock` | integer | no | `0` | ≥ 0 |
| `weight_grams` | integer | no | `0` | Untuk ongkir |
| `status` | product_status | no | `active` | `draft`/`active`/`archived` |
| `is_featured` | boolean | no | `false` | — |
| `created_at` / `updated_at` | timestamptz | no | `now()` | — |

### 3.6 `product_images`

| Kolom | Tipe | Null | Keterangan |
| --- | --- | --- | --- |
| `id` | uuid | no | PK |
| `product_id` | uuid | no | FK → `products.id`, cascade |
| `url` | text | no | URL publik |
| `storage_path` | text | yes | Path bucket |
| `alt_text` | text | yes | Aksesibilitas |
| `is_primary` | boolean | no | Maks. 1 per produk |
| `sort_order` | integer | no | Urutan |
| `created_at` | timestamptz | no | — |

### 3.7 `cart_events`

| Kolom | Tipe | Null | Keterangan |
| --- | --- | --- | --- |
| `id` | bigint identity | no | PK |
| `store_id` | uuid | no | FK → `stores.id`, cascade |
| `session_id` | text | no | UUID anonim |
| `product_id` | uuid | yes | FK → `products.id`, set null |
| `event_type` | cart_event_type | no | `add`/`update`/`remove`/`clear`/`checkout_started`/`checkout_completed` |
| `quantity` | integer | no | Default 1 |
| `unit_price` | numeric(14,2) | yes | Snapshot |
| `referrer` | text | yes | Tanpa query sensitif |
| `created_at` | timestamptz | no | — |

### 3.8 `postal_codes`

| Kolom | Tipe | Null | Keterangan |
| --- | --- | --- | --- |
| `id` | bigint identity | no | PK |
| `postal_code` | varchar(5) | no | `^[0-9]{5}$` |
| `village` | text | no | Kelurahan |
| `district` | text | no | Kecamatan |
| `city` | text | no | Kota/kabupaten |
| `province` | text | no | Provinsi |
| `city_id` | text | yes | ID destinasi ongkir |

Unik: `(postal_code, village, district)`.

### 3.9 `orders`

| Kolom | Tipe | Null | Default | Keterangan |
| --- | --- | --- | --- | --- |
| `id` | uuid | no | `gen_random_uuid()` | PK |
| `store_id` | uuid | no | — | FK → `stores.id`, restrict |
| `order_number` | text | no | `generate_order_number()` | Unik global |
| `checkout_token` | uuid | no | — | Satu token untuk semua toko |
| `session_id` | text | yes | — | Tautan event cart |
| `customer_name` | text | no | — | — |
| `customer_email` | citext | no | — | — |
| `customer_phone` | text | no | — | `62...` |
| `postal_code` | varchar(5) | yes | — | 5 digit |
| `address_line` | text | no | — | Jalan/nomor |
| `village`/`district`/`city`/`province` | text | yes | — | Snapshot |
| `notes` | text | yes | — | ≤ 500 karakter |
| `shipping_courier` | text | yes | — | `jne`, `jnt`, dst. |
| `shipping_service` | text | yes | — | `REG`, `YES`, dst. |
| `shipping_etd` | text | yes | — | Estimasi |
| `shipping_cost` | numeric(14,2) | no | `0` | 0 jika pending |
| `shipping_pending` | boolean | no | `false` | Dikonfirmasi penjual |
| `subtotal` | numeric(14,2) | no | — | Dihitung server |
| `total` | numeric(14,2) | no | — | subtotal + ongkir |
| `status` | order_status | no | `whatsapp_sent` | — |
| `created_at` / `updated_at` | timestamptz | no | `now()` | — |
| `completed_at` | timestamptz | yes | — | — |

**Constraint:** `UNIQUE (checkout_token, store_id)` mencegah order ganda saat retry.

### 3.10 `order_items`

| Kolom | Tipe | Null | Keterangan |
| --- | --- | --- | --- |
| `id` | uuid | no | PK |
| `order_id` | uuid | no | FK → `orders.id`, cascade |
| `product_id` | uuid | yes | FK → `products.id`, set null |
| `product_name` | text | no | Snapshot |
| `product_sku` | text | yes | Snapshot |
| `unit_price` | numeric(14,2) | no | Snapshot |
| `quantity` | integer | no | > 0 |
| `line_total` | numeric(16,2) | no | Generated |
| `created_at` | timestamptz | no | — |

### 3.11 `auth_attempts`

| Kolom | Tipe | Null | Keterangan |
| --- | --- | --- | --- |
| `id` | bigint identity | no | PK |
| `action` | text | no | `login`/`register`/`refresh`/`password` |
| `identifier_hash` | text | no | SHA-256 email/identifier |
| `ip` | inet | yes | IP percobaan |
| `success` | boolean | no | Default false |
| `created_at` | timestamptz | no | — |

Dipakai untuk rate limit login (5 kegagalan/15 menit per email atau IP) dan
registrasi (5 percobaan/jam per IP). RLS aktif tanpa policy; hanya
`service_role`.

### 3.12 `rate_limit_buckets`

| Kolom | Tipe | Null | Keterangan |
| --- | --- | --- | --- |
| `key` | text | no | PK; `scope:` + SHA-256 identitas |
| `count` | integer | no | Jumlah permintaan pada window |
| `reset_at` | timestamptz | no | Akhir window |
| `updated_at` | timestamptz | no | Untuk cleanup cron |

Dipakai rate limit endpoint publik. RLS aktif tanpa policy; hanya
`service_role` dan fungsi `consume_rate_limit()`.

### 3.13 Enum

| Enum | Nilai |
| --- | --- |
| `admin_role` | `superadmin`, `seller` |
| `store_status` | `pending`, `active`, `suspended` |
| `product_status` | `draft`, `active`, `archived` |
| `order_status` | `pending`, `whatsapp_sent`, `confirmed`, `processing`, `shipped`, `completed`, `cancelled` |
| `cart_event_type` | `add`, `update`, `remove`, `clear`, `checkout_started`, `checkout_completed` |

### 3.14 View

| View | Isi |
| --- | --- |
| `v_pos_daily_summary` | Per toko per hari: order, item, pendapatan, AOV |
| `v_product_performance` | Per produk: unit terjual, pendapatan |
| `v_cart_insights` | Per produk: add 7 hari, sesi unik, terakhir ditambahkan |
| `v_store_overview` | Ringkasan toko: produk aktif, order, pendapatan 30 hari |

---

## 4. DBML (dbdiagram.io)

```dbml
Enum admin_role {
  superadmin
  seller
}

Enum store_status {
  pending
  active
  suspended
}

Enum product_status {
  draft
  active
  archived
}

Enum order_status {
  pending
  whatsapp_sent
  confirmed
  processing
  shipped
  completed
  cancelled
}

Enum cart_event_type {
  add
  update
  remove
  clear
  checkout_started
  checkout_completed
}

Table admins {
  id uuid [pk, default: `gen_random_uuid()`]
  email citext [unique, not null]
  password_hash text [not null]
  full_name text [not null]
  role admin_role [not null, default: 'seller']
  is_active boolean [not null, default: false]
  last_login_at timestamptz
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}

Table admin_sessions {
  id uuid [pk, default: `gen_random_uuid()`]
  admin_id uuid [not null, ref: > admins.id]
  token_hash text [unique, not null]
  user_agent text
  ip inet
  expires_at timestamptz [not null]
  revoked_at timestamptz
  created_at timestamptz [not null, default: `now()`]

  indexes {
    admin_id
    expires_at
  }
}

Table stores {
  id uuid [pk, default: `gen_random_uuid()`]
  owner_id uuid [unique, not null, ref: > admins.id]
  name text [not null]
  slug text [unique, not null]
  tagline text
  description text
  logo_url text
  whatsapp_number text [not null]
  contact_email citext
  origin_address text
  origin_postal_code varchar(5)
  origin_city text
  origin_city_id text
  origin_province text
  currency char(3) [not null, default: 'IDR']
  low_stock_threshold integer [not null, default: 5]
  status store_status [not null, default: 'pending']
  rejection_reason text
  approved_at timestamptz
  approved_by uuid [ref: > admins.id]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]

  indexes {
    status
    owner_id
  }

  Note: 'Toko tidak boleh active tanpa origin_city & origin_postal_code.'
}

Table categories {
  id uuid [pk, default: `gen_random_uuid()`]
  name text [unique, not null]
  slug text [unique, not null]
  sort_order integer [not null, default: 0]
  created_at timestamptz [not null, default: `now()`]
}

Table products {
  id uuid [pk, default: `gen_random_uuid()`]
  store_id uuid [not null, ref: > stores.id]
  category_id uuid [ref: > categories.id]
  name text [not null]
  slug text [not null]
  sku text
  description text
  price numeric(14,2) [not null]
  compare_at_price numeric(14,2)
  stock integer [not null, default: 0]
  weight_grams integer [not null, default: 0]
  status product_status [not null, default: 'active']
  is_featured boolean [not null, default: false]
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]

  indexes {
    (store_id, slug) [unique]
    (store_id, sku) [unique, note: 'partial: WHERE sku IS NOT NULL']
    (store_id, status, created_at)
    category_id
    name [note: 'GIN trigram']
  }
}

Table product_images {
  id uuid [pk, default: `gen_random_uuid()`]
  product_id uuid [not null, ref: > products.id]
  url text [not null]
  storage_path text
  alt_text text
  is_primary boolean [not null, default: false]
  sort_order integer [not null, default: 0]
  created_at timestamptz [not null, default: `now()`]

  indexes {
    (product_id, sort_order)
  }
}

Table cart_events {
  id bigint [pk, increment]
  store_id uuid [not null, ref: > stores.id]
  session_id text [not null]
  product_id uuid [ref: > products.id]
  event_type cart_event_type [not null]
  quantity integer [not null, default: 1]
  unit_price numeric(14,2)
  referrer text
  created_at timestamptz [not null, default: `now()`]

  indexes {
    (store_id, created_at)
    (store_id, product_id, created_at)
    (session_id, created_at)
    (event_type, created_at)
  }
}

Table postal_codes {
  id bigint [pk, increment]
  postal_code varchar(5) [not null]
  village text [not null]
  district text [not null]
  city text [not null]
  province text [not null]
  city_id text

  indexes {
    postal_code
    (postal_code, village, district) [unique]
  }
}

Table orders {
  id uuid [pk, default: `gen_random_uuid()`]
  store_id uuid [not null, ref: > stores.id]
  order_number text [unique, not null, default: `generate_order_number()`]
  checkout_token uuid [not null]
  session_id text
  customer_name text [not null]
  customer_email citext [not null]
  customer_phone text [not null]
  postal_code varchar(5)
  address_line text [not null]
  village text
  district text
  city text
  province text
  notes text
  shipping_courier text
  shipping_service text
  shipping_etd text
  shipping_cost numeric(14,2) [not null, default: 0]
  shipping_pending boolean [not null, default: false]
  subtotal numeric(14,2) [not null]
  total numeric(14,2) [not null]
  status order_status [not null, default: 'whatsapp_sent']
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
  completed_at timestamptz

  indexes {
    (checkout_token, store_id) [unique]
    (store_id, created_at)
    status
    customer_phone
    session_id
  }
}

Table order_items {
  id uuid [pk, default: `gen_random_uuid()`]
  order_id uuid [not null, ref: > orders.id]
  product_id uuid [ref: > products.id]
  product_name text [not null]
  product_sku text
  unit_price numeric(14,2) [not null]
  quantity integer [not null]
  line_total numeric(16,2) [note: 'GENERATED: unit_price * quantity']
  created_at timestamptz [not null, default: `now()`]

  indexes {
    order_id
    product_id
  }
}

Table auth_attempts {
  id bigint [pk, increment]
  action text [not null, note: 'login | register | refresh | password']
  identifier_hash text [not null]
  ip inet
  success boolean [not null, default: false]
  created_at timestamptz [not null, default: `now()`]

  indexes {
    (action, identifier_hash, created_at)
    (action, ip, created_at)
  }
}

Table rate_limit_buckets {
  key text [pk]
  count integer [not null, default: 0]
  reset_at timestamptz [not null]
  updated_at timestamptz [not null, default: `now()`]

  indexes {
    updated_at
  }
}
```

---

## 5. SQL DDL

SQL DDL lengkap dan **source of truth** ada di:

- [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql) — enum, tabel, index, trigger, view, RLS, fungsi registrasi/approval, Realtime, storage.
- [`supabase/migrations/0002_auth.sql`](../supabase/migrations/0002_auth.sql) — `auth_attempts` + relaksasi constraint origin toko.
- [`supabase/migrations/0003_checkout.sql`](../supabase/migrations/0003_checkout.sql) — RPC `create_checkout` atomik (order per toko, stok, idempotensi).
- [`supabase/migrations/0004_order_status.sql`](../supabase/migrations/0004_order_status.sql) — RPC `set_order_status` (restore stok saat `cancelled`, idempoten).
- [`supabase/migrations/0005_rate_limits.sql`](../supabase/migrations/0005_rate_limits.sql) — `rate_limit_buckets` + RPC `consume_rate_limit`.
- [`supabase/seed.sql`](../supabase/seed.sql) — superadmin awal + kategori.
- [`supabase/seed-postal-codes.sql`](../supabase/seed-postal-codes.sql) — contoh kode pos untuk autocomplete.

Isi ringkas migrasi:

| Bagian | Detail |
| --- | --- |
| Ekstensi | `pgcrypto`, `citext`, `pg_trgm` |
| Enum | `admin_role`, `store_status`, `product_status`, `order_status`, `cart_event_type` |
| Tabel | 12 tabel (lihat kamus), termasuk `auth_attempts` dan `rate_limit_buckets` |
| Index | `store_id` + status, trigram pencarian, unique `(checkout_token, store_id)` |
| Trigger | `updated_at` otomatis |
| View | 4 view pelaporan |
| RLS | public hanya toko/produk aktif; seller hanya `store_id` sendiri; superadmin semua |
| Fungsi | `register_seller()`, `set_store_status()` (transaksional, `service_role` saja); `create_checkout()` untuk order split atomik; `set_order_status()` untuk ubah status + restore stok; `consume_rate_limit()` untuk rate limit terdistribusi |
| Realtime | **Broadcast** (topik HMAC); tanpa Postgres Changes pada MVP |
| Storage | bucket publik `product-images` |
> Baseline ini **squash**. Database single-tenant lama harus di-reset lebih dulu (lihat `docs/SETUP.md`). Jangan menjalankan `0001_init.sql` di atas skema lama.

### 5.1 Klaim JWT yang dipakai RLS

Klaim ini dipakai jika ada akses langsung ke database (defense in depth).
Realtime dashboard **tidak** memakai Postgres Changes; lihat §6.5.

> Aplikasi memakai access token custom (`role` = `seller`/`superadmin`,
> `storeId`, `sid`) yang diverifikasi oleh `proxy.ts` dan API server. Contoh
> di atas adalah format klaim yang diharapkan RLS bila database diakses
> langsung; token aplikasi tidak dikirim ke Supabase.

```json
{
  "sub": "<admin_id>",
  "role": "authenticated",
  "app_metadata": {
    "role": "seller",
    "store_id": "<store_id>"
  }
}
```

Superadmin memakai `app_metadata.role = "superadmin"` dan `store_id = null`.

### 5.2 Fungsi transaksi

| Fungsi | Kegunaan |
| --- | --- |
| `register_seller(...)` | Insert `admins` (seller, nonaktif) + `stores` (pending) dalam satu transaksi |
| `set_store_status(store_id, status, actor)` | Approve/suspend toko sekaligus aktif/nonaktifkan akun pemilik |
| `create_checkout(payload)` | Membuat satu order per toko, memotong stok atomik, menyimpan snapshot item, dan idempoten berdasarkan `checkout_token`; hanya `service_role` |
| `set_order_status(order_id, store_id, status)` | Mengubah status order dengan scope toko; restore stok sekali saat `cancelled`; order batal tidak dapat diaktifkan lagi; hanya `service_role` |
| `consume_rate_limit(key, limit, window_seconds)` | Fixed-window rate limit atomik; mengembalikan `allowed`, `remaining`, `reset_at`; hanya `service_role` |

Semua fungsi `SECURITY DEFINER` dan hanya diberikan ke `service_role`.

---

## 6. Catatan Implementasi

### 6.1 Checkout split

```text
1. Terima checkout_token, item[] (masing-masing punya store_id), identitas, alamat,
   pilihan kurir/layanan per toko.
2. Validasi Zod: toko aktif, produk aktif, stok cukup, origin toko lengkap.
3. Idempotensi: SELECT order WHERE checkout_token = $1.
   Jika sudah ada, kembalikan order lama.
4. Hitung subtotal per toko dari harga database.
5. Hitung ulang ongkir per toko dari origin toko + kota tujuan + berat.
6. Dalam satu transaksi RPC:
   - kurangi stok secara atomik (WHERE stock >= qty),
   - insert orders + order_items,
   - insert cart_events checkout_completed per toko.
7. Bangun pesan WhatsApp per toko.
8. Kembalikan array { orderNumber, storeName, whatsappUrl, total }.
```

### 6.2 Registrasi & approval

- Registrasi memakai `register_seller()`; email/slug unik; toko `pending`.
- Superadmin memanggil `set_store_status(id, 'active'|'suspended'|'pending', actor)`.
- Login seller hanya jika `admins.is_active = true` **dan** `stores.status = 'active'`.

### 6.3 Catatan isolasi

Data toko dan produk yang **aktif** memang bersifat publik, sehingga RLS tidak
menyembunyikan toko lain dari seller yang sedang login. Karena itu:

- Setiap query dashboard seller **wajib** menambahkan filter `store_id`.
- RLS adalah lapisan kedua, bukan satu-satunya kontrol.
- Tabel sensitif (`orders`, `order_items`, `cart_events`, `admin_sessions`)
  sudah diisolasi ketat per `store_id` / admin.

Uji isolasi wajib membuktikan seller A tidak dapat membaca order, item, atau
event cart milik seller B.

### 6.4 Retensi

| Data | Retensi |
| --- | --- |
| `cart_events` | 90 hari, lalu hapus/agregasi |
| `orders` | Permanen |
| `admin_sessions` | Dibersihkan 7 hari setelah `expires_at` |
| `auth_attempts` | 90 hari (cron cleanup) |
| `rate_limit_buckets` | 1 hari (cron cleanup) |
| `postal_codes` | Permanen |

### 6.5 Realtime Broadcast

Realtime dashboard memakai **Supabase Realtime Broadcast**, bukan Postgres
Changes:

- Topik seller: `HMAC-SHA256(ADMIN_JWT_SECRET, "store:<store_id>")`.
- Topik superadmin: `HMAC-SHA256(ADMIN_JWT_SECRET, "platform")`.
- Server mengirim sinyal setelah mutasi (order, stok, cart, status toko).
- Payload hanya `{ type, storeId, at }` tanpa PII.
- Client mengambil data terbaru lewat API ber-JWT.
- Tidak ada tabel yang perlu ditambahkan ke publication.

Dengan demikian Realtime tidak bergantung pada JWT yang ditandatangani oleh
Supabase, sehingga tetap cocok dengan auth custom dan API key Supabase format
baru.

---

## 7. Pemetaan Kebutuhan → Tabel

| Kebutuhan PRD | Tabel/View |
| --- | --- |
| Marketplace & toko | `stores`, `v_store_overview` |
| Auth & approval | `admins`, `admin_sessions`, `stores.status` |
| CRUD produk | `products`, `product_images`, `categories` |
| Cart & insight | `cart_events`, `v_cart_insights` |
| Checkout split | `orders`, `order_items`, `postal_codes` |
| Dashboard seller | `orders`, `order_items`, `v_pos_daily_summary`, `v_product_performance` |
| Dashboard superadmin | `v_store_overview`, `v_pos_daily_summary` |
| Ongkir per toko | `stores.origin_*`, `products.weight_grams` |
