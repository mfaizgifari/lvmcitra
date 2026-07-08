'use client';

import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import type { MerchantWithProfile } from '@/types/database.types';
import { useState } from 'react';
import { MerchantFormModal } from './merchant-form-modal';
import { ArchiveMerchantDialog } from './archive-merchant-dialog';

// ponytail: single modalState replaces editMerchant + selectedMerchant
interface MerchantTableProps {
  merchants: MerchantWithProfile[];
}

export function MerchantTable({ merchants }: MerchantTableProps) {
  const [modalState, setModalState] = useState<{ mode: 'create' | 'edit' | 'view'; merchant: MerchantWithProfile | null } | null>(null);
  const [archiveMerchant, setArchiveMerchant] = useState<MerchantWithProfile | null>(null);

  if (merchants.length === 0) {
    return (
      <div className="text-center py-16 bg-white rounded-2xl border border-slate-100">
        <div className="w-16 h-16 mx-auto rounded-full bg-slate-100 flex items-center justify-center mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z" />
            <path d="m3 9 2.45-4.9A2 2 0 0 1 7.24 3h9.52a2 2 0 0 1 1.8 1.1L21 9" />
            <path d="M12 3v6" />
          </svg>
        </div>
        <p className="text-slate-500 font-medium">Tidak ada merchant ditemukan</p>
        <p className="text-sm text-slate-400 mt-1">Coba ubah filter pencarian Anda</p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop view: Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/80">
                <TableHead className="font-semibold text-slate-700">Nama Toko</TableHead>
                <TableHead className="font-semibold text-slate-700">Pemilik</TableHead>
                <TableHead className="font-semibold text-slate-700 hidden md:table-cell">Alamat</TableHead>
                <TableHead className="font-semibold text-slate-700">Kontak</TableHead>
                <TableHead className="font-semibold text-slate-700 text-center">Jarak</TableHead>
                <TableHead className="font-semibold text-slate-700 text-center">Status</TableHead>

                <TableHead className="font-semibold text-slate-700 text-center">PIC</TableHead>
                <TableHead className="font-semibold text-slate-700 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {merchants.map((merchant) => (
                <TableRow
                  key={merchant.id}
                  className="hover:bg-[#003D79]/5 cursor-pointer transition-colors group"
                >
                  <TableCell onClick={() => setModalState({ mode: 'view', merchant })} className="font-medium text-slate-900 max-w-[200px]">
                    <div className="truncate font-semibold group-hover:text-[#003D79] transition-colors">{merchant.name}</div>
                    {merchant.notes && (
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {merchant.notes}
                      </p>
                    )}
                  </TableCell>
                  <TableCell onClick={() => setModalState({ mode: 'view', merchant })} className="text-slate-600 font-medium">{merchant.owner_name}</TableCell>
                  <TableCell onClick={() => setModalState({ mode: 'view', merchant })} className="text-slate-500 hidden md:table-cell max-w-[250px]">
                    <div className="truncate">{merchant.address}</div>
                  </TableCell>
                  <TableCell onClick={() => setModalState({ mode: 'view', merchant })} className="text-slate-600 font-medium">{merchant.contact_no}</TableCell>
                  <TableCell onClick={() => setModalState({ mode: 'view', merchant })} className="text-center">
                    <span className="text-sm font-semibold text-slate-700">
                      {Number(merchant.distance_km).toFixed(1)} KM
                    </span>
                  </TableCell>
                  <TableCell onClick={() => setModalState({ mode: 'view', merchant })} className="text-center">
                    {merchant.status === 'ACQUIRED' ? (
                      <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 gap-1 font-semibold">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        Acquired
                      </Badge>
                    ) : (
                      <Badge className="bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 gap-1 font-semibold">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                        </svg>
                        Not Acquired
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell onClick={() => setModalState({ mode: 'view', merchant })} className="text-center font-semibold text-slate-700 text-xs">
                    {merchant.acquired_by || '-'}
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger render={
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 cursor-pointer">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-500 hover:text-[#003D79]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="1" />
                            <circle cx="12" cy="5" r="1" />
                            <circle cx="12" cy="19" r="1" />
                          </svg>
                        </Button>
                      } />
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => setModalState({ mode: 'edit', merchant })}
                          className="cursor-pointer"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                          </svg>
                          Edit Data
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setArchiveMerchant(merchant)}
                          className="cursor-pointer text-red-600 focus:text-red-600"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect width="20" height="5" x="2" y="3" rx="1" />
                            <path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" />
                            <path d="M10 12h4" />
                          </svg>
                          Arsipkan
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile view: Card grid */}
      {/* ponytail: mobile responsive card grid replaces horizontal scrolling table */}
      <div className="grid grid-cols-1 gap-4 md:hidden">
        {merchants.map((merchant) => {
          const isAcquired = merchant.status === 'ACQUIRED';
          return (
            <div
              key={merchant.id}
              className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4 hover:border-[#003D79]/20 transition-all duration-300 relative overflow-hidden group cursor-pointer"
              onClick={() => setModalState({ mode: 'view', merchant })}
            >
              {/* Branded accent stripe */}
              <div className={`h-1.5 w-full absolute top-0 left-0 bg-gradient-to-r ${isAcquired ? 'from-emerald-400 to-[#003D79]' : 'from-rose-400 to-[#003D79]'}`} />

              <div className="flex justify-between items-start">
                <div className="space-y-1 pr-6 flex-1">
                  <h3 className="font-extrabold text-slate-900 group-hover:text-[#003D79] transition-colors truncate">{merchant.name}</h3>
                  <p className="text-xs text-slate-500 font-semibold truncate">Owner: {merchant.owner_name}</p>
                  <p className="text-xs text-slate-400 font-medium truncate">Contact: {merchant.contact_no}</p>
                </div>

                <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 cursor-pointer">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-slate-500 hover:text-[#003D79]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="1" />
                          <circle cx="12" cy="5" r="1" />
                          <circle cx="12" cy="19" r="1" />
                        </svg>
                      </Button>
                    } />
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => setModalState({ mode: 'edit', merchant })}
                        className="cursor-pointer"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                        </svg>
                        Edit Data
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setArchiveMerchant(merchant)}
                        className="cursor-pointer text-red-600 focus:text-red-600"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect width="20" height="5" x="2" y="3" rx="1" />
                          <path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8" />
                          <path d="M10 12h4" />
                        </svg>
                        Arsipkan
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs border-t border-slate-50 pt-3">
                <div className="space-y-0.5">
                  <span className="text-slate-400 block font-medium">Jarak</span>
                  <span className="font-bold text-slate-700">{Number(merchant.distance_km).toFixed(1)} KM</span>
                </div>
                <div className="space-y-0.5">
                  <span className="text-slate-400 block font-medium">Diakuisisi Oleh</span>
                  <span className="font-bold text-slate-700">
                    {merchant.acquired_by || '-'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {isAcquired ? (
                  <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 gap-1 font-semibold text-[10px] py-0.5 px-2 rounded-full">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Acquired
                  </Badge>
                ) : (
                  <Badge className="bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 gap-1 font-semibold text-[10px] py-0.5 px-2 rounded-full">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                    </svg>
                    Not Acquired
                  </Badge>
                )}

              </div>
            </div>
          );
        })}
      </div>

      {/* ponytail: unified modal for view + edit */}
      {modalState && (
        <MerchantFormModal
          mode={modalState.mode}
          merchant={modalState.merchant}
          open={!!modalState}
          onClose={() => setModalState(null)}
        />
      )}

      {/* Archive Dialog */}
      {archiveMerchant && (
        <ArchiveMerchantDialog
          merchant={archiveMerchant}
          open={!!archiveMerchant}
          onClose={() => setArchiveMerchant(null)}
        />
      )}
    </>
  );
}
