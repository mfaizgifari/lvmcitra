'use client';

// ponytail: merged three modals (create, update, details) into one component

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { createMerchant, updateMerchant } from '@/app/(dashboard)/merchants/actions';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import type { MerchantWithProfile } from '@/types/database.types';

// ponytail: single interface covers all three former modals
interface MerchantFormModalProps {
  mode: 'create' | 'edit' | 'view';
  merchant?: MerchantWithProfile | null;
  open: boolean;
  onClose: () => void;
}

const TITLES = {
  create: 'Tambah Merchant Baru',
  edit: 'Edit Data Merchant',
  view: 'Detail Merchant',
} as const;

const DESCRIPTIONS = {
  create: 'Isi data detail merchant potensial di wilayah Cabang Citra Raya.',
  edit: 'Perbarui data kunjungan lapangan untuk merchant ini.',
  view: 'Informasi lengkap data akuisisi merchant potensial Cabang Citra Raya.',
} as const;

function formatDate(dateStr: string) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(new Date(dateStr)) + ' WIB';
  } catch {
    return dateStr;
  }
}

export function MerchantFormModal({ mode, merchant, open, onClose }: MerchantFormModalProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(merchant?.photo_url || null);
  const [photoPreview2, setPhotoPreview2] = useState<string | null>(merchant?.photo_url_2 || null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoPreview(url);
  };

  const handlePhotoChange2 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoPreview2(url);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);
    const action = mode === 'edit' ? updateMerchant : createMerchant;
    const successMsg = mode === 'edit' ? 'Data merchant berhasil diperbarui!' : 'Merchant berhasil ditambahkan!';
    const errorMsg = mode === 'edit' ? 'Gagal memperbarui merchant' : 'Gagal menambahkan merchant';

    startTransition(async () => {
      const response = await action(null, formData);
      if (response.success) {
        toast.success(successMsg);
        onClose();
        router.refresh();
      } else {
        setErrorMessage(response.error);
        toast.error(response.error || errorMsg);
      }
    });
  };

  const isView = mode === 'view';

  // View mode: branded read-only layout
  if (isView && merchant) {
    const isAcquired = merchant.status === 'ACQUIRED';
    const acquiredBy = merchant.acquired_by || merchant.profiles?.full_name || '-';

    return (
      <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
        <DialogContent className="sm:max-w-[500px] overflow-hidden rounded-2xl border-0 p-0 shadow-2xl bg-white" showCloseButton={false}>
          {/* Top brand header stripe */}
          <div className={`h-1.5 w-full bg-gradient-to-r ${isAcquired ? 'from-emerald-400 to-[#003D79]' : 'from-rose-400 to-[#003D79]'}`} />

          <div className="p-6 space-y-6">
            <DialogHeader className="text-left space-y-2">
              <div className="flex items-center justify-between gap-4">
                <DialogTitle className="text-xl font-extrabold text-slate-900 tracking-tight">
                  {TITLES.view}
                </DialogTitle>
                {isAcquired ? (
                  <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-semibold text-xs py-1 px-2.5 rounded-full shrink-0">
                    Acquired
                  </Badge>
                ) : (
                  <Badge className="bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 font-semibold text-xs py-1 px-2.5 rounded-full shrink-0">
                    Not Acquired
                  </Badge>
                )}
              </div>
              <DialogDescription className="text-slate-500 font-medium text-xs">
                {DESCRIPTIONS.view}
              </DialogDescription>
            </DialogHeader>

            {/* Store Photos */}
            <div className="space-y-2">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Foto Lapangan (Dokumentasi)</p>
              <div className="grid grid-cols-2 gap-3">
                {/* Foto 1 */}
                <div className="relative h-32 rounded-xl overflow-hidden border border-slate-100 shadow-inner group">
                  <img
                    src={merchant.photo_url || getStorePhoto(merchant.name)}
                    alt={`${merchant.name} Foto 1`}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent pointer-events-none" />
                  <span className="absolute bottom-2 left-2 text-[9px] font-bold text-white tracking-wide drop-shadow-sm bg-black/40 px-1.5 py-0.5 rounded">
                    Foto 1
                  </span>
                </div>
                {/* Foto 2 */}
                <div className="relative h-32 rounded-xl overflow-hidden border border-slate-100 shadow-inner group">
                  <img
                    src={merchant.photo_url_2 || getStoreInteriorPhoto(merchant.name)}
                    alt={`${merchant.name} Foto 2`}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent pointer-events-none" />
                  <span className="absolute bottom-2 left-2 text-[9px] font-bold text-white tracking-wide drop-shadow-sm bg-black/40 px-1.5 py-0.5 rounded">
                    Foto 2
                  </span>
                </div>
              </div>
            </div>

            {/* Main info card */}
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-4">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nama Toko</p>
                <p className="text-base font-extrabold text-slate-900 mt-0.5">{merchant.name}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nama Pemilik</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">{merchant.owner_name}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Nomor Kontak (WA)</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">{merchant.contact_no}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Jarak Cabang</p>
                  <p className="text-sm font-semibold text-slate-800 mt-0.5">{Number(merchant.distance_km).toFixed(2)} KM</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status Akuisisi</p>
                  <p className="text-xs font-semibold text-slate-800 mt-0.5">
                    {isAcquired ? 'Terakuisisi' : 'Belum Terakuisisi'}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Alamat Lengkap</p>
                <p className="text-sm font-medium text-slate-600 mt-0.5 leading-relaxed">{merchant.address}</p>
              </div>

              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Catatan Lapangan</p>
                <p className="text-sm font-medium text-slate-600 mt-0.5 italic">
                  {merchant.notes || 'Tidak ada catatan tambahan.'}
                </p>
              </div>
            </div>

            {/* Acquisition Audit Details */}
            <div className="border-t border-slate-100 pt-4 space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-500">Diakuisisi Oleh (acquired_by):</span>
                <span className={`font-bold ${isAcquired ? 'text-slate-800' : 'text-slate-400'}`}>
                  {isAcquired ? acquiredBy : '-'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-500">Tanggal Akuisisi (date_acquired):</span>
                <span className={`font-bold ${isAcquired ? 'text-slate-800' : 'text-slate-400'}`}>
                  {isAcquired ? formatDate(merchant.updated_at) : '-'}
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                onClick={onClose}
                className="bg-[#003D79] hover:bg-[#002B54] text-white font-semibold rounded-xl cursor-pointer"
              >
                Tutup
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Create / Edit mode: form layout
  const submitLabel = mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Merchant';
  const prefix = mode === 'edit' ? 'edit' : 'create';

  return (
    <Dialog open={open} onOpenChange={(val) => {
      if (!val) onClose();
      setErrorMessage(null);
    }}>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{TITLES[mode]}</DialogTitle>
            <DialogDescription>{DESCRIPTIONS[mode]}</DialogDescription>
          </DialogHeader>

          {/* Hidden ID field for edit mode */}
          {mode === 'edit' && merchant && (
            <input type="hidden" name="id" value={merchant.id} />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor={`${prefix}-name`}>Nama Toko</Label>
              <Input
                id={`${prefix}-name`}
                name="name"
                defaultValue={merchant?.name}
                placeholder="Contoh: Toko Maju Jaya"
                required
                className="bg-slate-50/50 border-slate-200"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${prefix}-owner`}>Nama Pemilik</Label>
              <Input
                id={`${prefix}-owner`}
                name="owner_name"
                defaultValue={merchant?.owner_name}
                placeholder="Contoh: Budi Santoso"
                required
                className="bg-slate-50/50 border-slate-200"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${prefix}-contact`}>Nomor Kontak (WhatsApp)</Label>
              <Input
                id={`${prefix}-contact`}
                name="contact_no"
                defaultValue={merchant?.contact_no}
                placeholder="Contoh: 081234567890"
                required
                className="bg-slate-50/50 border-slate-200"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${prefix}-distance`}>Jarak dari Kantor Cabang (KM)</Label>
              <Input
                id={`${prefix}-distance`}
                name="distance_km"
                type="number"
                step="0.01"
                min="0"
                defaultValue={merchant ? Number(merchant.distance_km) : undefined}
                placeholder="Contoh: 1.5"
                required
                className="bg-slate-50/50 border-slate-200"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor={`${prefix}-status`}>Status Akuisisi</Label>
              <Select name="status" defaultValue={merchant?.status || 'NOT_ACQUIRED'}>
                <SelectTrigger id={`${prefix}-status`} className="bg-slate-50/50 border-slate-200 w-full">
                  <SelectValue placeholder="Pilih status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NOT_ACQUIRED">Belum Terakuisisi</SelectItem>
                  <SelectItem value="ACQUIRED">Sudah Terakuisisi</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor={`${prefix}-address`}>Alamat Lengkap</Label>
              <Textarea
                id={`${prefix}-address`}
                name="address"
                defaultValue={merchant?.address}
                placeholder="Tulis alamat lengkap toko..."
                required
                className="bg-slate-50/50 border-slate-200 min-h-[70px]"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor={`${prefix}-notes`}>Catatan Lapangan (Opsional)</Label>
              <Textarea
                id={`${prefix}-notes`}
                name="notes"
                defaultValue={merchant?.notes || ''}
                placeholder="Tambahkan info tambahan (misal: jam ramai, respon pemilik)..."
                className="bg-slate-50/50 border-slate-200 min-h-[70px]"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor={`${prefix}-photo-file`}>Foto Lapangan 1 (Opsional)</Label>

              {/* Preview 1 */}
              {photoPreview && (
                <div className="relative h-36 w-full rounded-xl overflow-hidden border border-slate-200 shadow-inner">
                  <img
                    src={photoPreview}
                    alt="Preview foto 1"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoPreview(null)}
                    className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs leading-none cursor-pointer"
                    aria-label="Hapus foto 1"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* File input 1 */}
              <label
                htmlFor={`${prefix}-photo-file`}
                className="flex items-center gap-3 cursor-pointer rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors px-4 py-3"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
                <span className="text-sm text-slate-500">
                  {photoPreview ? 'Ganti foto 1...' : 'Pilih foto 1 dari perangkat...'}
                </span>
                <input
                  id={`${prefix}-photo-file`}
                  name="photo_file"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
              </label>
              <p className="text-xs text-slate-400">Format: JPG, PNG, WebP. Maks 5MB.</p>

              {/* Simpan URL foto lama saat edit */}
              {mode === 'edit' && merchant?.photo_url && (
                <input type="hidden" name="existing_photo_url" value={merchant.photo_url} />
              )}
            </div>

            {/* Foto Lapangan 2 */}
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor={`${prefix}-photo-file-2`}>Foto Lapangan 2 (Opsional)</Label>

              {/* Preview 2 */}
              {photoPreview2 && (
                <div className="relative h-36 w-full rounded-xl overflow-hidden border border-slate-200 shadow-inner">
                  <img
                    src={photoPreview2}
                    alt="Preview foto 2"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setPhotoPreview2(null)}
                    className="absolute top-2 right-2 bg-black/50 hover:bg-black/70 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs leading-none cursor-pointer"
                    aria-label="Hapus foto 2"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* File input 2 */}
              <label
                htmlFor={`${prefix}-photo-file-2`}
                className="flex items-center gap-3 cursor-pointer rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors px-4 py-3"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
                <span className="text-sm text-slate-500">
                  {photoPreview2 ? 'Ganti foto 2...' : 'Pilih foto 2 dari perangkat...'}
                </span>
                <input
                  id={`${prefix}-photo-file-2`}
                  name="photo_file_2"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange2}
                />
              </label>
              <p className="text-xs text-slate-400">Format: JPG, PNG, WebP. Maks 5MB.</p>

              {/* Simpan URL foto lama saat edit */}
              {mode === 'edit' && merchant?.photo_url_2 && (
                <input type="hidden" name="existing_photo_url_2" value={merchant.photo_url_2} />
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor={`${prefix}-acquired-by`}>Diakuisisi Oleh (Opsional)</Label>
              <Input
                id={`${prefix}-acquired-by`}
                name="acquired_by"
                defaultValue={merchant?.acquired_by || ''}
                placeholder="Contoh: Budi Santoso"
                className="bg-slate-50/50 border-slate-200"
              />
              <p className="text-xs text-slate-400">Nama staff yang mengakuisisi merchant ini</p>
            </div>
          </div>

          {errorMessage && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {errorMessage}
            </div>
          )}

          <DialogFooter className="pt-4 flex gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isPending}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer"
            >
              {isPending ? 'Menyimpan...' : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ponytail: self-contained trigger button for the merchants page (replaces CreateMerchantModal)
export function CreateMerchantButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md shadow-blue-500/20 cursor-pointer"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-4 h-4 mr-2"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
        Tambah Merchant
      </Button>
      <MerchantFormModal
        mode="create"
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

// ponytail: helper to map merchant names to beautiful Unsplash store photos (YAGNI database migration)
function getStorePhoto(name: string): string {
  const lowercaseName = name.toLowerCase();
  if (lowercaseName.includes('sembako') || lowercaseName.includes('berkah')) {
    return 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('makan') || lowercaseName.includes('ani') || lowercaseName.includes('warung')) {
    return 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('apotek') || lowercaseName.includes('sehat')) {
    return 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('bengkel') || lowercaseName.includes('jaya')) {
    return 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('salon') || lowercaseName.includes('ayu')) {
    return 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('bangunan') || lowercaseName.includes('maju')) {
    return 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('laundry') || lowercaseName.includes('clean')) {
    return 'https://images.unsplash.com/photo-1517677208171-0bc6725a3e60?auto=format&fit=crop&w=600&q=80';
  }
  // Default storefront image
  return 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=600&q=80';
}

// ponytail: helper to map merchant names to beautiful Unsplash store interiors (YAGNI database migration)
function getStoreInteriorPhoto(name: string): string {
  const lowercaseName = name.toLowerCase();
  if (lowercaseName.includes('sembako') || lowercaseName.includes('berkah')) {
    return 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('makan') || lowercaseName.includes('ani') || lowercaseName.includes('warung')) {
    return 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('apotek') || lowercaseName.includes('sehat')) {
    return 'https://images.unsplash.com/photo-1607619056574-7b8d304b3b86?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('bengkel') || lowercaseName.includes('jaya')) {
    return 'https://images.unsplash.com/photo-1507767439269-2c64f107e609?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('salon') || lowercaseName.includes('ayu')) {
    return 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('bangunan') || lowercaseName.includes('maju')) {
    return 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=600&q=80';
  }
  if (lowercaseName.includes('laundry') || lowercaseName.includes('clean')) {
    return 'https://images.unsplash.com/photo-1545173168-9f19472ef7f4?auto=format&fit=crop&w=600&q=80';
  }
  // Default store interior
  return 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=600&q=80';
}
