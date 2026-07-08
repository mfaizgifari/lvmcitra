# Product Requirement Document (PRD) & Technical Specification
## Project: LVM Branch Evaluation Dashboard (Livin' Merchant Acquisition Monitoring)

Dokumen ini disusun sebagai panduan teknis komprehensif bagi AI Coding Agent untuk membangun aplikasi dashboard pemantauan evaluasi akuisisi **Livin' Merchant (LVM)** oleh staff kantor cabang bank. Proyek ini menggunakan modern web tech stack: **Next.js (App Router), Supabase (Auth, Database, RLS), dan Tailwind CSS**.

---

## 1. Project Overview & Business Logic

### 1.1 Latar Belakang & Masalah
Kantor cabang bank bertanggung jawab untuk melakukan ekspansi ekosistem digital merchant melalui aplikasi **Livin' Merchant (LVM)**. Saat ini, pencatatan data merchant potensial yang belum terakuisisi sering kali masih tercecer menggunakan spreadsheet manual. Hal ini menyulitkan monitoring progress lapangan, penilaian performa klaster cabang, serta koordinasi antar staff cabang.

### 1.2 Solusi
Sebuah dashboard internal berbasis web yang secara spesifik menyajikan data direktori merchant di wilayah kerja masing-masing cabang. Dashboard ini berfungsi sebagai *Single Source of Truth* untuk memantau toko mana saja yang sudah menggunakan LVM (`ACQUIRED`) atau belum (`NOT_ACQUIRED`), serta memfasilitasi pemutakhiran data lapangan secara real-time.

### 1.3 Target Pengguna & Cakupan Akses
* **Staff / Karyawan Cabang (User):** Memiliki hak akses penuh untuk melihat ringkasan performa cabang mereka sendiri, mencari/memfilter data merchant di zonanya, dan melakukan pemutakhiran (update) profile data toko serta status akuisisi. Staff *tidak boleh* melihat atau memodifikasi data dari cabang lain.
* **Super Admin / Regional Manager (Opsional/Masa Depan):** Mengawasi seluruh cabang (di luar cakupan MVP ini, namun arsitektur database harus mendukung skalabilitas ini).

---

## 2. Tech Stack Architecture

Aplikasi wajib dibangun dengan spesifikasi teknologi berikut:
* **Framework Utama:** Next.js 14/15 (App Router) memanfaatkan Server Components untuk rendering data cepat dan Server Actions untuk mutasi data yang aman.
* **Database & BaaS:** Supabase PostgreSQL untuk data relasional, Supabase Auth untuk manajemen session user berbasis cookie yang terproteksi aman.
* **Security Layer:** Supabase Row Level Security (RLS) dipadukan dengan Next.js Middleware untuk proteksi halaman ganda (Database-level & Routing-level).
* **Styling & Design System:** Tailwind CSS untuk utilitas style yang responsif dan Shadcn UI (atau komponen primitif Radix) untuk konsistensi komponen seperti Dialog, Select, Dropdown, dan Form UI.
* **Validasi Data:** Zod Schema Validation untuk menjamin integritas data sebelum masuk ke database.

---

## 3. Database Schema (PostgreSQL / Supabase)

Eksekusi script SQL berikut di dalam Supabase SQL Editor untuk menyusun tabel, foreign key constraints, indexes, dan otomatisasi sinkronisasi user profiles.

```sql
-- 1. Tabel Kantor Cabang (Branches)
CREATE TABLE public.branches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_code VARCHAR(50) UNIQUE NOT NULL,
    branch_name VARCHAR(150) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Tabel Profil Karyawan (Profiles) - Terikat dengan auth.users milik Supabase
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name VARCHAR(150) NOT NULL,
    branch_id UUID REFERENCES public.branches(id) ON DELETE SET NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'STAFF',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Tabel Data Merchant / Toko (Merchants)
CREATE TABLE public.merchants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    address TEXT NOT NULL,
    owner_name VARCHAR(100) NOT NULL,
    contact_no VARCHAR(25) NOT NULL,
    status VARCHAR(25) NOT NULL DEFAULT 'NOT_ACQUIRED', -- Nilai: 'ACQUIRED' atau 'NOT_ACQUIRED'
    distance_km NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- 4. Pembuatan Database Indexes untuk Optimasi Query & Filtering
CREATE INDEX idx_merchants_branch_id ON public.merchants(branch_id);
CREATE INDEX idx_merchants_status ON public.merchants(status);
CREATE INDEX idx_merchants_distance ON public.merchants(distance_km);
CREATE INDEX idx_profiles_branch_id ON public.profiles(branch_id);

-- 5. Trigger Otomatisasi Sinkronisasi auth.users ke public.profiles saat Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', 'Staff Cabang'),
    'STAFF'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

---

## 4. Row Level Security (RLS) Policies

Keamanan data bersifat mutlak. Jalankan perintah SQL berikut untuk memastikan isolasi data antar cabang berjalan ketat di level database.

```sql
-- Mengaktifkan RLS pada seluruh tabel inti
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;

-- Policy untuk tabel Profiles (User dapat membaca profil mereka sendiri)
CREATE POLICY "Users can view own profile" 
ON public.profiles FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = id);

-- Policy untuk tabel Merchants (Isolasi berbasis branch_id)
-- Staff hanya bisa melihat data merchant yang dikelola oleh kantor cabangnya sendiri
CREATE POLICY "Staff can view merchants from their own branch" 
ON public.merchants FOR SELECT 
USING (
  branch_id = (SELECT branch_id FROM public.profiles WHERE id = auth.uid())
);

-- Staff hanya bisa mengupdate data merchant yang berada dalam kelolaan cabangnya
CREATE POLICY "Staff can update merchants from their own branch" 
ON public.merchants FOR UPDATE 
USING (
  branch_id = (SELECT branch_id FROM public.profiles WHERE id = auth.uid())
)
WITH CHECK (
  branch_id = (SELECT branch_id FROM public.profiles WHERE id = auth.uid())
);
```

---

## 5. Struktur Folder Aplikasi (Next.js App Router)

Gunakan struktur direktori modular berikut untuk memisahkan logika Server Actions, Client Components, dan konfigurasi Supabase Client/Server.

```text
src/
├── app/
│   ├── (auth)/
│   │   └── login/
│   │       ├── page.tsx            # Form Login Staff (Clean Minimalist UI)
│   │       └── actions.ts          # Server Action untuk Handle Login Session
│   ├── (dashboard)/
│   │   ├── layout.tsx              # Sidebar Global Navigation & Auth Guard Check
│   │   ├── page.tsx                # Dashboard Analytics Overview (KPI Cards)
│   │   └── merchants/
│   │       ├── page.tsx            # Main Directory: Tabel, Search, & Server Filtering
│   │       └── actions.ts          # Server Action untuk CRUD/Update Data Merchant
│   ├── layout.tsx                  # Root Layout, Global CSS Providers
│   └── page.tsx                    # Landing Root dengan Auto-Redirect Logic
├── components/
│   ├── ui/                         # Reusable Basic UI Components (Shadcn-like)
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── badge.tsx
│   │   ├── table.tsx
│   │   └── dialog.tsx
│   ├── dashboard/
│   │   └── kpi-cards.tsx           # Komponen Visual Ringkasan Metrik Angka
│   └── merchants/
│   │   ├── filter-controls.tsx     # Komponen Filter Jarak, Status, dan Search Term
│   │   └── update-merchant-modal.tsx # Sheet/Modal Form Mutasi Pembaruan Data
├── lib/
│   ├── supabase/
│   │   ├── client.ts               # Browser Client SDK Instance
│   │   ├── middleware.ts           # Logika Proteksi Route Berbasis Token Cookie
│   │   └── server.ts               # Server Component Client SDK Instance
│   └── utils.ts                    # Utility tailwind-merge & Formatter Angka/Jarak
├── types/
│   └── database.types.ts           # Definisi Type Mappings PostgreSQL
└── middleware.ts                   # Next.js Edge Middleware Hook
```

---

## 6. Core Features & Detail User Flows

### 6.1 Autentikasi & Proteksi Routing
1. **User Login Flow:** User mengakses Halaman Login (`/login`). Memasukkan kredensial email dan password corporate. Client memanggil Server Action untuk berkomunikasi dengan Supabase Auth. Sesi tokens disimpan di dalam HTTP-only secure cookies.
2. **Middleware Guard Flow:** Jika user yang belum terautentikasi mencoba mengakses `/merchants` atau `/dashboard`, middleware secara otomatis mendeteksi ketiadaan session cookie dan me-redirect paksa ke `/login`. Sebaliknya, jika user sudah login mencoba membuka halaman `/login`, mereka di-redirect langsung ke `/dashboard`.

### 6.2 Dashboard Summary (Overview Analytics)
Saat staff membuka halaman utama `/dashboard`, aplikasi melakukan query aggregate data merchant yang terasosiasi dengan `branch_id` mereka:
* **Total Target Merchants:** `COUNT(*)` dari seluruh merchant di kantor cabang tersebut.
* **Acquired Merchants:** `COUNT(*)` dengan filter `status = 'ACQUIRED'`.
* **Not Acquired Merchants:** `COUNT(*)` dengan filter `status = 'NOT_ACQUIRED'`.
* **Acquisition Rate (%):** Perhitungan dinamis `(Acquired / Total Target) * 100` ditampilkan dalam visual progress bar interaktif dengan aksen warna korporat yang elegan.

### 6.3 Merchant Directory (Tabel & Filter Interaktif)
Menampilkan daftar seluruh data toko potensial dalam format tabel data yang komprehensif. Halaman wajib mendukung query params untuk memfasilitasi pencarian server-side:
* **Search Input:** Melakukan query pencarian substring *case-insensitive* pada kolom `name` (Nama Toko) atau `owner_name` (Nama Pemilik).
* **Status Filter Toggle:** Menyaring data berdasarkan pilihan status: `All`, `Acquired`, dan `Not Acquired`.
* **Distance Sorting/Filter:** Menyaring merchant berdasarkan batas jarak tertentu dari kantor cabang (Contoh opsi: `< 1 KM`, `1 - 5 KM`, `> 5 KM`) atau melakukan sorting urutan terdekat ke terjauh untuk efisiensi rute kunjungan lapangan staff.

### 6.4 Update Mutation (Pembaruan Data Lapangan)
Ketika staff mengklik tombol aksi "Edit Data" pada baris merchant tertentu:
1. Sebuah **Modal / Sheet Slide-Over Form** akan muncul di layar membawa data merchant saat ini.
2. Form memuat input field: *Nama Toko, Alamat Lengkap, Nama Pemilik, Nomor Kontak (WA/Telepon), Jarak (KM), Status Kondisi LVM (Dropdown Select/Toggle), dan Catatan Lapangan (Notes).*
3. Saat disubmit, data dilempar ke **Next.js Server Action**. Di dalam action, data divalidasi menggunakan Zod Schema. Jika valid, sistem memicu perintah `UPDATE` ke tabel `merchants`, memperbarui kolom data terkait, serta menyisipkan `auth.uid()` ke dalam field `updated_by`.
4. Setelah eksekusi query database berhasil, Server Action memicu fungsi `revalidatePath('/merchants')` yang menyebabkan Next.js memperbarui UI tabel secara instan tanpa reload halaman, menjaga performa aplikasi tetap reaktif.

---

## 7. Referensi Kode & Boilerplate Inti

Agent AI harus mengacu pada potongan kode standar industri berikut saat mengimplementasikan sistem:

### 7.1 Supabase Server Client (`src/lib/supabase/server.ts`)
Mengonfigurasi instansiasi Supabase Client khusus untuk dieksekusi di level Server (Server Components, Route Handlers, dan Server Actions) menggunakan pengelolaan cookie otomatis.

```typescript
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export function createClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Penanganan jika dipanggil dari Server Component yang bersifat read-only
          }
        },
      },
    }
  );
}
```

### 7.2 Server Action Mutasi Data (`src/app/(dashboard)/merchants/actions.ts`)
Menangani operasi pembaruan data secara aman di sisi server dengan validasi tipe data yang ketat.

```typescript
'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

// Skema validasi input form menggunakan Zod
const updateMerchantSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(3, "Nama merchant minimal 3 karakter"),
  address: z.string().min(5, "Alamat wajib diisi dengan jelas"),
  owner_name: z.string().min(2, "Nama pemilik wajib diisi"),
  contact_no: z.string().min(8, "Nomor kontak minimal 8 digit"),
  status: z.enum(['ACQUIRED', 'NOT_ACQUIRED']),
  distance_km: z.number().min(0, "Jarak tidak boleh bernilai negatif"),
  notes: z.string().optional(),
});

export async function updateMerchantData(formData: unknown) {
  const supabase = createClient();
  
  // Ambil user aktif dari auth session
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: 'Sesi anda telah berakhir. Silakan login kembali.' };
  }

  // Validasi data input menggunakan skema Zod
  const result = updateMerchantSchema.safeParse(formData);
  if (!result.success) {
    return { success: false, error: result.error.flatten().fieldErrors };
  }

  const data = result.data;

  // Lakukan operasi update data ke PostgreSQL via Supabase Client
  const { error } = await supabase
    .from('merchants')
    .update({
      name: data.name,
      address: data.address,
      owner_name: data.owner_name,
      contact_no: data.contact_no,
      status: data.status,
      distance_km: data.distance_km,
      notes: data.notes,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', data.id);

  if (error) {
    return { success: false, error: error.message };
  }

  // Picu revalidasi data agar cache halaman ter-update secara real-time
  revalidatePath('/merchants');
  revalidatePath('/dashboard');
  
  return { success: true };
}
```

---

## 8. Panduan Desain Antarmuka (UI/UX Styling Tokens)

Aplikasi ditargetkan untuk penggunaan profesional korporat, sehingga pemilihan token Tailwind CSS harus mengikuti aturan kebersihan berikut:

* **Sistem Warna Dashboard:**
  * Background Utama Canvas: `#F8FAFC` (`bg-slate-50`) atau `#F1F5F9` (`bg-slate-100`) untuk nuansa bersih, modern, dan tidak melelahkan mata.
  * Warna Utama Korporat (Primary): `#0F172A` (`bg-slate-900`) untuk elemen text & sidebar utama, berikan aksen navy atau deep blue untuk tombol aksi (`bg-blue-600 hover:bg-blue-700`).
* **Visual Indikator Status (Badge):**
  * Merchant Sudah Terakuisisi (`ACQUIRED`): Gunakan badge berlatar hijau lembut `bg-emerald-50 text-emerald-700 border-emerald-200` dengan ikon tanda centang kecil di depannya.
  * Merchant Belum Terakuisisi (`NOT_ACQUIRED`): Gunakan badge berlatar merah lembut `bg-rose-50 text-rose-700 border-rose-200` untuk memicu urgensi tindak lanjut bagi staff cabang.
* **Layout Responsif:** Komponen tabel di dalam `/merchants` wajib dibungkus menggunakan container `overflow-x-auto` demi mengamankan layout agar tidak rusak (*broken layout*) saat diakses oleh staff melalui perangkat mobile/tablet di area lapangan.

---

## 9. Langkah Kerja Implementasi untuk Agent AI (Execution Steps)

Ikuti tahapan logis berikut untuk mendeploy aplikasi dari dasar tanpa bug:

1. **Fase 1: Setup Database & RLS.** Salin skrip SQL di bab 3 & 4 ke Supabase SQL Editor. Tambahkan data dummy minimal 3 data cabang, 3 akun pendaftaran user, serta masing-masing cabang memiliki minimal 5-7 data merchant dengan status acak.
2. **Fase 2: Autentikasi & Sesi Cookie.** Implementasikan routing `/login`. Pastikan file `middleware.ts` dan logic auth cookie di `src/lib/supabase/` terintegrasi sempurna sehingga proteksi route berjalan lancar.
3. **Fase 3: Pembuatan Layout Utama & Sidebar.** Susun `layout.tsx` di bawah kelompok route `(dashboard)` yang menyajikan sidebar navigasi responsif, info nama profile user aktif, beserta tombol logout.
4. **Fase 4: Dashboard KPI & Analytics.** Selesaikan halaman `/dashboard` dengan melakukan fetching query server-side ter-aggregate untuk menghitung rasio kesuksesan akuisisi merchant.
5. **Fase 5: Fitur Utama Tabel Direktori.** Susun halaman `/merchants` untuk menampilkan visualisasi data tabel. Pasangkan controller search bar dan filter status. Hubungkan controller tersebut dengan pembaruan URL SearchParams agar query database berjalan dinamis di server.
6. **Fase 6: Form Mutasi & Validasi Akhir.** Buat dialog form untuk memperbarui data merchant. Tautkan pengiriman form dengan Server Action `updateMerchantData`. Uji penanganan error validasi Zod untuk memastikan seluruh tipe data tersimpan ke database secara aman dan akurat.
