import { createClient } from '@/lib/supabase/server';
import { FilterControls } from '@/components/merchants/filter-controls';
import { MerchantTable } from '@/components/merchants/merchant-table';
import { CreateMerchantButton } from '@/components/merchants/merchant-form-modal';
import type { MerchantWithProfile } from '@/types/database.types';

interface PageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    distance?: string;
    sort?: string;
  }>;
}

export default async function MerchantsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const search = params.search || '';
  const status = params.status || 'all';
  const distance = params.distance || 'all';
  const sort = params.sort || 'distance_asc';

  const supabase = await createClient();

  let query = supabase
    .from('merchants')
    .select('*, profiles:updated_by(full_name)')
    .eq('is_archived', false);

  if (search) {
    const sanitized = search.replace(/[%_,().]/g, '');
    if (sanitized) {
      query = query.or(`name.ilike.%${sanitized}%,owner_name.ilike.%${sanitized}%`);
    }
  }

  // Apply status filter
  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  // Apply distance filter
  if (distance === 'lt1') {
    query = query.lt('distance_km', 1);
  } else if (distance === '1to5') {
    query = query.gte('distance_km', 1).lte('distance_km', 5);
  } else if (distance === 'gt5') {
    query = query.gt('distance_km', 5);
  }

  // Apply sorting
  if (sort === 'name_asc') {
    query = query.order('name', { ascending: true });
  } else if (sort === 'name_desc') {
    query = query.order('name', { ascending: false });
  } else if (sort === 'distance_desc') {
    query = query.order('distance_km', { ascending: false });
  } else {
    // default distance_asc
    query = query.order('distance_km', { ascending: true });
  }

  let { data: merchants, error } = await query;

  // Fallback: if acquired_profile join fails (FK not yet created), retry without it
  if (error) {
    console.warn('Retrying merchants query without acquired_profile join:', error.message);
    let fallbackQuery = supabase
      .from('merchants')
      .select('*, profiles:updated_by(full_name)')
      .eq('is_archived', false);

    if (search) {
      const sanitized = search.replace(/[%_,().]/g, '');
      if (sanitized) fallbackQuery = fallbackQuery.or(`name.ilike.%${sanitized}%,owner_name.ilike.%${sanitized}%`);
    }
    if (status && status !== 'all') fallbackQuery = fallbackQuery.eq('status', status);
    if (distance === 'lt1') fallbackQuery = fallbackQuery.lt('distance_km', 1);
    else if (distance === '1to5') fallbackQuery = fallbackQuery.gte('distance_km', 1).lte('distance_km', 5);
    else if (distance === 'gt5') fallbackQuery = fallbackQuery.gt('distance_km', 5);
    if (sort === 'name_asc') fallbackQuery = fallbackQuery.order('name', { ascending: true });
    else if (sort === 'name_desc') fallbackQuery = fallbackQuery.order('name', { ascending: false });
    else if (sort === 'distance_desc') fallbackQuery = fallbackQuery.order('distance_km', { ascending: false });
    else fallbackQuery = fallbackQuery.order('distance_km', { ascending: true });

    const fallback = await fallbackQuery;
    merchants = fallback.data;
    if (fallback.error) {
      console.error('Error fetching merchants:', fallback.error);
    }
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Direktori Merchant
          </h1>
          <p className="text-slate-500 mt-1">
            Kelola dan pantau progress merchant di wilayah Cabang Citra Raya.
          </p>
        </div>
        <CreateMerchantButton />
      </div>

      {/* Filter and search controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <FilterControls />
      </div>

      {/* Merchant Table */}
      <MerchantTable merchants={(merchants as MerchantWithProfile[]) || []} />
    </div>
  );
}
