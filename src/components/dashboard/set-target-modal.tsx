'use client';

import { useActionState, useState, useEffect } from 'react';
import { setMonthlyTarget } from '@/app/(dashboard)/dashboard/actions';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface SetTargetModalProps {
  currentTarget: number;
  year: number;
  month: number;
  monthLabel: string;
}

const initialState = { success: false, error: null as string | null };

export function SetTargetModal({ currentTarget, year, month, monthLabel }: SetTargetModalProps) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(setMonthlyTarget, initialState);

  // Close modal on success
  useEffect(() => {
    if (state.success) {
      const t = setTimeout(() => setOpen(false), 800);
      return () => clearTimeout(t);
    }
  }, [state.success]);

  return (
    <>
      {/* Trigger button — only rendered for ADMIN (parent controls render) */}
      <button
        id="btn-set-monthly-target"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#003D79]/8 hover:bg-[#003D79]/15 border border-[#003D79]/20 text-[#003D79] text-xs font-semibold transition-all duration-200 cursor-pointer group"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
        Edit Target
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm rounded-2xl border border-slate-100 shadow-2xl p-0 overflow-hidden">
          {/* Header accent */}
          <div className="h-[3px] w-full bg-gradient-to-r from-[#FFB700] via-[#EA7200] to-[#003D79]" />

          <div className="p-6">
            <DialogHeader>
              <DialogTitle className="text-slate-900 font-extrabold text-lg">
                Set Target Bulan Ini
              </DialogTitle>
              <DialogDescription className="text-slate-500 text-sm mt-1">
                {monthLabel} — Target akuisisi merchant
              </DialogDescription>
            </DialogHeader>

            {/* Current target display */}
            <div className="mt-4 p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#003D79]/10 flex items-center justify-center shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-[#003D79]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <circle cx="12" cy="12" r="6" />
                  <circle cx="12" cy="12" r="2" />
                </svg>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Target Saat Ini</p>
                <p className="text-slate-800 font-extrabold text-base">{currentTarget} Merchant</p>
              </div>
            </div>

            <form action={formAction} className="mt-5 space-y-4">
              {/* Hidden year & month */}
              <input type="hidden" name="year" value={year} />
              <input type="hidden" name="month" value={month} />

              {/* Target input */}
              <div className="space-y-1.5">
                <label htmlFor="target-input" className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Target Baru
                </label>
                <div className="relative">
                  <input
                    id="target-input"
                    name="target"
                    type="number"
                    min={1}
                    max={999}
                    defaultValue={currentTarget}
                    required
                    className="w-full h-11 px-4 pr-20 rounded-xl border border-slate-200 bg-white text-slate-900 font-bold text-lg focus:outline-none focus:ring-2 focus:ring-[#003D79]/30 focus:border-[#003D79] transition-all"
                    placeholder="20"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-semibold">
                    merchant
                  </span>
                </div>
              </div>

              {/* Error message */}
              {state.error && !state.success && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <p className="text-xs text-rose-700 font-medium">{state.error}</p>
                </div>
              )}

              {/* Success message */}
              {state.success && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-emerald-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  <p className="text-xs text-emerald-700 font-medium">Target berhasil disimpan!</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 h-10 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={pending || state.success}
                  id="btn-submit-target"
                  className="flex-1 h-10 rounded-xl bg-gradient-to-r from-[#003D79] to-[#00529C] text-white text-sm font-bold shadow-md shadow-[#003D79]/20 hover:shadow-lg hover:shadow-[#003D79]/30 hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {pending ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                      </svg>
                      Menyimpan...
                    </>
                  ) : 'Simpan Target'}
                </button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

