'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { archiveMerchant } from '@/app/(dashboard)/merchants/actions';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { Merchant } from '@/types/database.types';

interface ArchiveMerchantDialogProps {
  merchant: Merchant;
  open: boolean;
  onClose: () => void;
}

export function ArchiveMerchantDialog({
  merchant,
  open,
  onClose,
}: ArchiveMerchantDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleConfirm = () => {
    startTransition(async () => {
      const response = await archiveMerchant(merchant.id);
      if (response.success) {
        toast.success(`Merchant "${merchant.name}" berhasil diarsipkan!`);
        onClose();
        router.refresh();
      } else {
        toast.error(response.error);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(val) => {
      if (!val) onClose();
    }}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-slate-900">Arsipkan Merchant</DialogTitle>
          <DialogDescription className="text-slate-500 pt-2">
            Apakah Anda yakin ingin mengarsipkan <strong>{merchant.name}</strong>? Merchant ini tidak akan ditampilkan lagi di direktori aktif maupun perhitungan statistik dashboard.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="pt-4 flex gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
            className="cursor-pointer"
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={isPending}
            className="bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer"
          >
            {isPending ? 'Mengarsipkan...' : 'Ya, Arsipkan'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
