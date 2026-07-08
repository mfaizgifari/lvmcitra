import { createClient } from '@/lib/supabase/server';
import { KPICards } from '@/components/dashboard/kpi-cards';
import { SetTargetModal } from '@/components/dashboard/set-target-modal';
import type { DashboardStats } from '@/types/database.types';

export default async function DashboardPage() {
  const supabase = await createClient();

  // ponytail: auth guard removed — middleware + layout already protect this route
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user!.id)
    .single();

  const isAdmin = profile?.role === 'ADMIN';

  // ponytail: consolidated 5 database count queries into a single select query
  const { data: merchants } = await supabase
    .from('merchants')
    .select('status, distance_km, updated_at')
    .eq('is_archived', false);

  const merchantList = merchants || [];
  const total = merchantList.length;
  const acquired = merchantList.filter((m) => m.status === 'ACQUIRED').length;
  const notAcquired = total - acquired;
  const acquisitionRate = total > 0 ? (acquired / total) * 100 : 0;

  // Monthly target — fetch from DB, fallback to 20 if admin hasn't set it yet
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1-indexed

  const { data: targetRow } = await supabase
    .from('monthly_targets')
    .select('target')
    .eq('year', currentYear)
    .eq('month', currentMonth)
    .maybeSingle();

  const MONTHLY_TARGET = targetRow?.target ?? 20;

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const acquiredThisMonth = merchantList.filter((m) => {
    if (m.status !== 'ACQUIRED') return false;
    const d = new Date(m.updated_at);
    return d >= monthStart && d <= new Date(monthEnd.getFullYear(), monthEnd.getMonth(), monthEnd.getDate(), 23, 59, 59);
  }).length;
  const targetProgress = Math.min((acquiredThisMonth / MONTHLY_TARGET) * 100, 100);
  const remaining = Math.max(MONTHLY_TARGET - acquiredThisMonth, 0);
  const daysInMonth = monthEnd.getDate();
  const dayOfMonth = now.getDate();
  const daysRemaining = daysInMonth - dayOfMonth;
  const pacePerDay = daysRemaining > 0 ? (remaining / daysRemaining).toFixed(1) : '0';

  const dLt1 = merchantList.filter((m) => Number(m.distance_km) < 1).length;
  const d1to5 = merchantList.filter((m) => {
    const d = Number(m.distance_km);
    return d >= 1 && d <= 5;
  }).length;
  const dGt5 = merchantList.filter((m) => Number(m.distance_km) > 5).length;
  const maxVal = Math.max(dLt1, d1to5, dGt5, 1);

  const stats: DashboardStats = {
    totalMerchants: total,
    acquiredMerchants: acquired,
    notAcquiredMerchants: notAcquired,
    acquisitionRate,
    targetProgress,
  };

  const userName = profile?.full_name || 'Staff';
  const monthLabel = now.toLocaleString('id-ID', { month: 'long', year: 'numeric' });

  // Get current hour for greeting
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Selamat Pagi' : hour < 17 ? 'Selamat Siang' : 'Selamat Malam';

  // SVG Donut metrics
  const circleCircumference = 314.16;
  const strokeDashoffset = circleCircumference - (acquisitionRate / 100) * circleCircumference;

  return (
    <div className="space-y-8 animate-fade-in-up">
      {/* Header with quick statistics brief */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {greeting}, {userName}
          </h1>
          <p className="text-slate-500 mt-1 font-medium">
            Berikut ringkasan kunjungan dan akuisisi merchant Cabang Citra Raya.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <KPICards stats={stats} />

      {/* Analytics & Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Donut Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-100 p-6 rounded-2xl shadow-sm relative overflow-hidden group animate-fade-in-up" style={{ animationDelay: '200ms', animationFillMode: 'both' }}>
          <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-emerald-500 to-[#003D79]" />
          <h2 className="text-md font-bold text-slate-900">Breakdown Status Akuisisi</h2>
          <p className="text-xs text-slate-400 font-medium mb-4">Rasio merchant terakuisisi vs belum terakuisisi</p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-8 mt-6">
            <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  className="stroke-rose-100/70"
                  strokeWidth="11"
                  fill="transparent"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  className="stroke-emerald-500 transition-all duration-1000 ease-out"
                  strokeWidth="11"
                  fill="transparent"
                  strokeDasharray={circleCircumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-slate-900 tracking-tight">{acquisitionRate.toFixed(0)}%</span>
                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Acquired</span>
              </div>
            </div>

            <div className="space-y-3.5 flex-1 w-full">
              <div className="flex items-center gap-3 p-3 bg-emerald-50/40 rounded-xl border border-emerald-100/50">
                <div className="w-3 h-3 rounded-full bg-emerald-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Acquired</p>
                  <p className="text-sm text-slate-900 font-extrabold">{acquired} <span className="text-xs text-slate-500 font-medium">Merchant</span></p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-rose-50/40 rounded-xl border border-rose-100/50">
                <div className="w-3 h-3 rounded-full bg-rose-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold text-rose-800 uppercase tracking-wider">Not Acquired</p>
                  <p className="text-sm text-slate-900 font-extrabold">{notAcquired} <span className="text-xs text-slate-500 font-medium">Merchant</span></p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Distance Bar Chart */}
        <div className="lg:col-span-7 bg-white border border-slate-100 p-6 rounded-2xl shadow-sm relative overflow-hidden group animate-fade-in-up" style={{ animationDelay: '300ms', animationFillMode: 'both' }}>
          <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#003D79] to-[#FFB700]" />
          <h2 className="text-md font-bold text-slate-900">Distribusi Jarak Merchant</h2>
          <p className="text-xs text-slate-400 font-medium mb-4">Pengelompokan merchant berdasarkan jarak kantor cabang</p>

          <div className="space-y-4 mt-6">
            {[
              { label: '< 1 KM (Sangat Dekat)', count: dLt1, color: 'from-[#003D79] to-[#67B2E8]' },
              { label: '1 - 5 KM (Wilayah Kerja Utama)', count: d1to5, color: 'from-[#FFB700] to-[#EA7200]' },
              { label: '> 5 KM (Wilayah Luar/Pinggiran)', count: dGt5, color: 'from-slate-400 to-slate-500' }
            ].map((item, idx) => {
              const barPercentage = maxVal > 0 ? (item.count / maxVal) * 100 : 0;
              const sharePercentage = total > 0 ? ((item.count / total) * 100).toFixed(0) : '0';
              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-700">{item.label}</span>
                    <span className="font-extrabold text-[#003D79] bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md text-[10px]">{item.count} Toko</span>
                  </div>
                  <div className="h-6 w-full bg-slate-50 rounded-lg overflow-hidden border border-slate-100 relative">
                    <div
                      className={`h-full bg-gradient-to-r ${item.color} rounded-lg transition-all duration-1000 ease-out flex items-center pl-3`}
                      style={{ width: `${barPercentage}%` }}
                    >
                      {item.count > 0 && (
                        <span className="text-[10px] text-white font-extrabold drop-shadow-sm">
                          {sharePercentage}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Monthly Acquisition Target Chart */}
      <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-sm relative overflow-hidden group animate-fade-in-up" style={{ animationDelay: '350ms', animationFillMode: 'both' }}>
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#FFB700] via-[#EA7200] to-[#003D79]" />

        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2 mb-6">
          <div>
            <h2 className="text-md font-bold text-slate-900">Target Akuisisi Bulan Ini</h2>
            <p className="text-xs text-slate-400 font-medium">
              {monthLabel} — Target {MONTHLY_TARGET} merchant
            </p>
          </div>
          {/* Right side: status badge + admin edit button */}
          <div className="flex items-center gap-2 self-start flex-wrap">
            {targetProgress >= 100 ? (
              <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold uppercase tracking-wider">✓ Target Tercapai</span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-bold uppercase tracking-wider">On Progress</span>
            )}
            {/* Admin-only: edit target button */}
            {isAdmin && (
              <SetTargetModal
                currentTarget={MONTHLY_TARGET}
                year={currentYear}
                month={currentMonth}
                monthLabel={monthLabel}
              />
            )}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 items-center">

          {/* Half-circle SVG Gauge */}
          <div className="relative flex flex-col items-center shrink-0">
            <svg width="180" height="98" viewBox="0 0 180 98" className="overflow-visible">
              {/* Track arc */}
              <path
                d="M 14 90 A 76 76 0 0 1 166 90"
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="14"
                strokeLinecap="round"
              />
              {/* Progress arc */}
              <path
                d="M 14 90 A 76 76 0 0 1 166 90"
                fill="none"
                stroke="url(#gaugeGrad)"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={`${Math.PI * 76}`}
                strokeDashoffset={`${Math.PI * 76 - (targetProgress / 100) * Math.PI * 76}`}
                style={{ transition: 'stroke-dashoffset 1.2s ease-out' }}
              />
              <defs>
                <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FFB700" />
                  <stop offset="100%" stopColor="#003D79" />
                </linearGradient>
              </defs>
              {/* Center label */}
              <text x="90" y="82" textAnchor="middle" className="font-black" style={{ fontFamily: 'inherit' }}>
                <tspan fontSize="26" fontWeight="900" fill="#0f172a">{acquiredThisMonth}</tspan>
                <tspan fontSize="13" fontWeight="600" fill="#94a3b8">/{MONTHLY_TARGET}</tspan>
              </text>
            </svg>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider -mt-1">Acquired This Month</p>
          </div>

          {/* Stats grid */}
          <div className="flex-1 w-full grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-center">
              <p className="text-2xl font-extrabold text-[#003D79]">{acquiredThisMonth}</p>
              <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wide mt-1">Sudah Akuisisi</p>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-center">
              <p className="text-2xl font-extrabold text-amber-500">{remaining}</p>
              <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wide mt-1">Sisa Target</p>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-center">
              <p className="text-2xl font-extrabold text-slate-700">{daysRemaining}</p>
              <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wide mt-1">Hari Tersisa</p>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-center">
              <p className="text-2xl font-extrabold text-rose-500">{pacePerDay}</p>
              <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wide mt-1">Merchant/Hari</p>
            </div>
          </div>
        </div>

        {/* Segmented progress bar */}
        <div className="mt-6 space-y-2">
          <div className="flex justify-between text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            <span>Progress Target Bulan Ini</span>
            <span>{targetProgress.toFixed(0)}%</span>
          </div>
          <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex">
            {/* Acquired segment */}
            <div
              className="h-full bg-gradient-to-r from-[#FFB700] to-[#EA7200] rounded-l-full transition-all duration-1000 ease-out"
              style={{ width: `${Math.min(targetProgress, 100)}%` }}
            />
          </div>
          <div className="flex gap-6 text-[10px] text-slate-500 font-medium">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#FFB700] inline-block" />Acquired bulan ini</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-slate-200 inline-block" />Sisa target</span>
          </div>
        </div>
      </div>

      {/* Quick Info & Office Summary */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm relative overflow-hidden group animate-fade-in-up" style={{ animationDelay: '400ms', animationFillMode: 'both' }}>
        <h2 className="text-md font-bold text-slate-900 mb-4">Informasi Wilayah Operasional</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#003D79]/10 flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-[#003D79]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Wilayah Kerja Utama</p>
              <p className="text-sm font-bold text-slate-800 mt-0.5">Citra Raya, Cikupa</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Progress Onboarding</p>
              <p className="text-sm font-bold text-slate-800 mt-0.5">{acquired} dari {total} Toko</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FFB700]/10 flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-[#EA7200]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v4" />
                <path d="m16.2 7.8 2.9-2.9" />
                <path d="M18 12h4" />
                <path d="m16.2 16.2 2.9 2.9" />
                <path d="M12 18v4" />
                <path d="m4.9 19.1 2.9-2.9" />
                <path d="M2 12h4" />
                <path d="m4.9 4.9 2.9 2.9" />
              </svg>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Target Follow-Up</p>
              <p className="text-sm font-bold text-slate-800 mt-0.5">{notAcquired} Merchant Belum Onboard</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
