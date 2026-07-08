// ponytail: no 'use client' — pure display component, zero interactivity
import { Card, CardContent } from '@/components/ui/card';
import type { DashboardStats } from '@/types/database.types';

interface KPICardsProps {
  stats: DashboardStats;
}

const cards = [
  {
    key: 'totalMerchants' as const,
    label: 'Total Merchant',
    description: 'Seluruh merchant target',
    gradient: 'from-blue-500 to-blue-600',
    bgLight: 'bg-blue-50',
    textColor: 'text-blue-700',
    iconBg: 'bg-blue-500/10',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-blue-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z" />
        <path d="m3 9 2.45-4.9A2 2 0 0 1 7.24 3h9.52a2 2 0 0 1 1.8 1.1L21 9" />
        <path d="M12 3v6" />
      </svg>
    ),
  },
  {
    key: 'acquiredMerchants' as const,
    label: 'Acquired',
    description: 'Sudah menggunakan LVM',
    gradient: 'from-emerald-500 to-emerald-600',
    bgLight: 'bg-emerald-50',
    textColor: 'text-emerald-700',
    iconBg: 'bg-emerald-500/10',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
    ),
  },
  {
    key: 'notAcquiredMerchants' as const,
    label: 'Not Acquired',
    description: 'Belum menggunakan LVM',
    gradient: 'from-rose-500 to-rose-600',
    bgLight: 'bg-rose-50',
    textColor: 'text-rose-700',
    iconBg: 'bg-rose-500/10',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-rose-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
    ),
  },
];

export function KPICards({ stats }: KPICardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
      {cards.map((card, idx) => (
        <Card
          key={card.key}
          className="border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-[#003D79]/5 transition-all duration-500 hover:-translate-y-1 bg-white rounded-2xl overflow-hidden relative group animate-fade-in-up"
          style={{ animationDelay: `${idx * 100}ms`, animationFillMode: 'both' }}
        >
          {/* Top border brand accent color stripe */}
          <div className={`h-1 w-full absolute top-0 left-0 bg-gradient-to-r ${
            card.key === 'totalMerchants' ? 'from-[#003D79] to-[#67B2E8]' :
            card.key === 'acquiredMerchants' ? 'from-emerald-400 to-emerald-600' :
            'from-rose-400 to-rose-600'
          }`} />

          <CardContent className="p-6 pt-7">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{card.label}</p>
                <p className="text-3xl font-extrabold text-slate-900 tracking-tight transition-transform duration-300 group-hover:scale-105 origin-left">
                  {stats[card.key]}
                </p>
                <p className="text-xs text-slate-500 font-medium">{card.description}</p>
              </div>
              <div className={`p-3 rounded-xl transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 ${card.iconBg}`}>
                {card.icon}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Pencapaian Target Card */}
      <Card 
        className="border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-[#003D79]/5 transition-all duration-500 hover:-translate-y-1 bg-white rounded-2xl overflow-hidden relative group animate-fade-in-up"
        style={{ animationDelay: '300ms', animationFillMode: 'both' }}
      >
        {/* Top accent for Rate card in Mandiri Yellow */}
        <div className="h-1 w-full absolute top-0 left-0 bg-gradient-to-r from-[#FFB700] to-[#EA7200]" />

        <CardContent className="p-6 pt-7">
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pencapaian Target</p>
                <p className="text-3xl font-extrabold text-slate-900 mt-1 tracking-tight transition-transform duration-300 group-hover:scale-105 origin-left">
                  {stats.targetProgress.toFixed(0)}%
                </p>
              </div>
              <div className="p-3 rounded-xl bg-amber-500/10 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-[#003D79]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <circle cx="12" cy="12" r="6" />
                  <circle cx="12" cy="12" r="2" />
                  <path d="m22 2-8 8" />
                  <path d="M16 2h6v6" />
                </svg>
              </div>
            </div>
            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FFB700] via-[#EA7200] to-[#003D79] rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${Math.min(stats.targetProgress, 100)}%` }}
                />
              </div>
              <p className="text-[10px] text-slate-400 font-medium">Progress target akuisisi bulan ini</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
