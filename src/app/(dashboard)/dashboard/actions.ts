'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const setTargetSchema = z.object({
  target: z.coerce
    .number()
    .int('Target harus bilangan bulat')
    .min(1, 'Target minimal 1 merchant')
    .max(999, 'Target maksimal 999 merchant'),
  year: z.coerce.number().int(),
  month: z.coerce.number().int().min(1).max(12),
});

export async function setMonthlyTarget(prevState: unknown, formData: FormData) {
  const supabase = await createClient();

  // Auth check
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: 'Sesi Anda telah berakhir. Silakan login kembali.' };
  }

  // Role check — server-side guard (defence-in-depth alongside RLS)
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'ADMIN') {
    return { success: false, error: 'Akses ditolak. Hanya admin yang dapat mengubah target.' };
  }

  // Validate input
  const result = setTargetSchema.safeParse({
    target: formData.get('target'),
    year: formData.get('year'),
    month: formData.get('month'),
  });

  if (!result.success) {
    const msg = Object.values(result.error.flatten().fieldErrors).flat()[0] || 'Input tidak valid';
    return { success: false, error: msg };
  }

  const { target, year, month } = result.data;

  // Upsert — update jika sudah ada row bulan ini, insert jika belum
  const { error } = await supabase.from('monthly_targets').upsert(
    { year, month, target, set_by: user.id },
    { onConflict: 'year,month' },
  );

  if (error) return { success: false, error: error.message };

  revalidatePath('/dashboard');
  return { success: true, error: null };
}

