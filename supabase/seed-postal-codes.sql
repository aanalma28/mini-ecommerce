-- ============================================================
-- Seed contoh kode pos (untuk autocomplete checkout)
-- Dataset lengkap dapat diimpor terpisah. city_id dibiarkan null
-- dan diresolusikan ke RajaOngkir saat menghitung ongkir.
-- ============================================================

insert into public.postal_codes (postal_code, village, district, city, province, city_id)
values
  ('10110', 'Gambir', 'Gambir', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10120', 'Sawah Besar', 'Sawah Besar', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10130', 'Kemayoran', 'Kemayoran', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10140', 'Senen', 'Senen', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10150', 'Cempaka Putih', 'Cempaka Putih', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10160', 'Menteng', 'Menteng', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10210', 'Tanah Abang', 'Tanah Abang', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10220', 'Bendungan Hilir', 'Tanah Abang', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10230', 'Karet Tengsin', 'Tanah Abang', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10240', 'Kebon Melati', 'Tanah Abang', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10250', 'Petamburan', 'Tanah Abang', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10260', 'Kebon Kacang', 'Tanah Abang', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10310', 'Menteng', 'Menteng', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10320', 'Cikini', 'Menteng', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10330', 'Pegangsaan', 'Menteng', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10340', 'Gondangdia', 'Menteng', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10350', 'Kebon Sirih', 'Menteng', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10360', 'Gambir', 'Gambir', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10410', 'Senen', 'Senen', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('10420', 'Kenari', 'Senen', 'Jakarta Pusat', 'DKI Jakarta', null),
  ('40111', 'Braga', 'Sumur Bandung', 'Bandung', 'Jawa Barat', null),
  ('40112', 'Kebon Pisang', 'Sumur Bandung', 'Bandung', 'Jawa Barat', null),
  ('40113', 'Merdeka', 'Sumur Bandung', 'Bandung', 'Jawa Barat', null),
  ('40114', 'Babakan Ciamis', 'Sumur Bandung', 'Bandung', 'Jawa Barat', null),
  ('40115', 'Sukajadi', 'Sukajadi', 'Bandung', 'Jawa Barat', null),
  ('50132', 'Sekayu', 'Semarang Tengah', 'Semarang', 'Jawa Tengah', null),
  ('60111', 'Ketabang', 'Genteng', 'Surabaya', 'Jawa Timur', null),
  ('60271', 'Wonokromo', 'Wonokromo', 'Surabaya', 'Jawa Timur', null),
  ('80111', 'Dauh Puri', 'Denpasar Barat', 'Denpasar', 'Bali', null),
  ('90111', 'Sawerigading', 'Ujung Pandang', 'Makassar', 'Sulawesi Selatan', null),
  ('20111', 'Petisah Tengah', 'Medan Petisah', 'Medan', 'Sumatera Utara', null),
  ('20212', 'Kesawan', 'Medan Barat', 'Medan', 'Sumatera Utara', null),
  ('55111', 'Prawirodirjan', 'Gondomanan', 'Yogyakarta', 'DI Yogyakarta', null),
  ('55221', 'Suryatmajan', 'Danurejan', 'Yogyakarta', 'DI Yogyakarta', null),
  ('70111', 'Kertak Baru Ilir', 'Banjarmasin Tengah', 'Banjarmasin', 'Kalimantan Selatan', null),
  ('76111', 'Klandasan Ulu', 'Balikpapan Kota', 'Balikpapan', 'Kalimantan Timur', null),
  ('25111', 'Belakang Tangsi', 'Padang Barat', 'Padang', 'Sumatera Barat', null),
  ('30111', 'Ilir Barat Permai', 'Bukit Kecil', 'Palembang', 'Sumatera Selatan', null)
on conflict (postal_code, village, district) do nothing;
