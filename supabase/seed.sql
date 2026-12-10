-- ============================================================
-- Seed marketplace multi-penjual
-- Jalankan setelah 0001_init.sql.
-- ============================================================

-- Superadmin awal.
-- Password default: ChangeMe123!  → WAJIB diubah setelah login pertama.
insert into public.admins (email, password_hash, full_name, role, is_active)
values (
  'superadmin@miniecommerce.local',
  crypt('ChangeMe123!', gen_salt('bf', 12)),
  'Super Admin',
  'superadmin',
  true
)
on conflict (email) do nothing;

insert into public.categories (name, slug, sort_order)
values
  ('Umum', 'umum', 1),
  ('Makanan & Minuman', 'makanan-minuman', 2),
  ('Fashion', 'fashion', 3),
  ('Elektronik', 'elektronik', 4),
  ('Rumah Tangga', 'rumah-tangga', 5)
on conflict (name) do nothing;
