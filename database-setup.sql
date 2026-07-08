-- ============================================================
-- LVM Citra Raya Dashboard — Database Setup Script
-- Jalankan script ini di Supabase SQL Editor
-- ============================================================

-- 1. Tabel Profil Karyawan (terikat auth.users)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name VARCHAR(150) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'STAFF',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tabel Merchant (semua milik Citra Raya, tanpa branch_id)
CREATE TABLE public.merchants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    address TEXT NOT NULL,
    owner_name VARCHAR(100) NOT NULL,
    contact_no VARCHAR(25) NOT NULL,
    status VARCHAR(25) NOT NULL DEFAULT 'NOT_ACQUIRED',
    distance_km NUMERIC(5,2) NOT NULL DEFAULT 0.00,

    notes TEXT,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- 3. Indexes untuk optimasi query
CREATE INDEX idx_merchants_status ON public.merchants(status);
CREATE INDEX idx_merchants_distance ON public.merchants(distance_km);
CREATE INDEX idx_merchants_archived ON public.merchants(is_archived);

-- 4. Trigger: auto-create profile saat user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', 'Staff Citra Raya'),
    'STAFF'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;

-- Profiles: user hanya bisa lihat & update profil sendiri
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
USING (auth.uid() = id);

-- Merchants: semua user yang login bisa CRUD (single branch)
CREATE POLICY "Authenticated users can view active merchants"
ON public.merchants FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert merchants"
ON public.merchants FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update merchants"
ON public.merchants FOR UPDATE
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- 6. Data Dummy: 7 Merchant area Citra Raya, Tangerang
INSERT INTO public.merchants (name, address, owner_name, contact_no, status, distance_km, notes) VALUES
('Toko Sembako Berkah Jaya', 'Ruko Citra Raya Blok A12 No.5, Cikupa, Tangerang', 'Haji Usman', '081234567890', 'ACQUIRED', 0.30, 'Toko sembako besar, ramai pengunjung'),
('Warung Makan Sederhana Bu Ani', 'Jl. Citra Raya Boulevard No.23, Cikupa, Tangerang', 'Ani Suryani', '085678901234', 'NOT_ACQUIRED', 0.75, 'Warung makan rumahan, belum tertarik LVM'),
('Apotek Sehat Farma', 'Ruko EcoPlaza Citra Raya Blok C3, Cikupa, Tangerang', 'dr. Rahmat Hidayat', '087812345678', 'ACQUIRED', 1.20, 'Apotek modern, sudah aktif menggunakan LVM'),
('Bengkel Motor Jaya Abadi', 'Jl. Ecopolis Square No.15, Citra Raya, Tangerang', 'Agus Pratama', '081298765432', 'NOT_ACQUIRED', 2.50, 'Bengkel motor cukup besar, owner belum ditemui'),
('Salon Cantik Ayu', 'Jl. Taman Puspa Citra Raya Blok D7, Cikupa, Tangerang', 'Ayu Lestari', '089912345678', 'NOT_ACQUIRED', 3.10, 'Salon kecantikan, perlu follow-up kunjungan'),
('Toko Bangunan Maju Terus', 'Jl. Citra Raya Utama No.88, Cikupa, Tangerang', 'Budi Santoso', '082134567890', 'ACQUIRED', 4.80, 'Toko bangunan besar, sudah onboarding LVM'),
('Laundry Express Clean', 'Ruko Garden City Citra Raya Blok B2, Cikupa, Tangerang', 'Siti Nurhaliza', '083145678901', 'NOT_ACQUIRED', 6.20, 'Laundry kiloan, lokasi agak jauh dari kantor cabang');
