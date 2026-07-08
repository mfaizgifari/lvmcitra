'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

type Result<T = void> = { success: true; data: T } | { success: false; error: string };

const merchantSchema = z.object({
  name: z.string().min(3, 'Nama merchant minimal 3 karakter'),
  address: z.string().min(5, 'Alamat wajib diisi dengan jelas'),
  owner_name: z.string().min(2, 'Nama pemilik wajib diisi'),
  contact_no: z.string().min(8, 'Nomor kontak minimal 8 digit'),
  status: z.enum(['ACQUIRED', 'NOT_ACQUIRED']),
  distance_km: z.coerce.number().min(0, 'Jarak tidak boleh negatif'),
  photo_url: z.string().nullable().optional(),
  photo_url_2: z.string().nullable().optional(),
  acquired_by: z.string().max(100).nullable().optional(),
  notes: z.string().optional().default(''),
});

const updateMerchantSchema = merchantSchema.extend({
  id: z.string().uuid(),
});

function extractMerchantData(formData: FormData, uploadedPhotoUrl?: string | null, uploadedPhotoUrl2?: string | null) {
  return {
    name: formData.get('name') as string,
    address: formData.get('address') as string,
    owner_name: formData.get('owner_name') as string,
    contact_no: formData.get('contact_no') as string,
    status: formData.get('status') as string,
    distance_km: formData.get('distance_km') as string,
    photo_url: uploadedPhotoUrl ?? null,
    photo_url_2: uploadedPhotoUrl2 ?? null,
    acquired_by: (formData.get('acquired_by') as string) || null,
    notes: formData.get('notes') as string,
  };
}

async function uploadMerchantPhoto(
  supabase: Awaited<ReturnType<typeof createClient>>,
  file: File,
  merchantId: string,
): Promise<Result<string>> {
  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = `${merchantId}.${ext}`;

  const { error } = await supabase.storage
    .from('merchant-photos')
    .upload(path, file, { upsert: true, contentType: file.type });

  if (error) {
    console.error('Photo upload error:', error.message);
    return { success: false, error: `Gagal upload foto: ${error.message}` };
  }

  const { data } = supabase.storage.from('merchant-photos').getPublicUrl(path);
  return { success: true, data: data.publicUrl };
}

function parseError(result: { success: false; error: z.ZodError }): string {
  const errors = result.error.flatten().fieldErrors;
  return (Object.values(errors).flat() as (string | undefined)[])[0] ?? 'Data tidak valid';
}

export async function createMerchant(prevState: unknown, formData: FormData): Promise<Result> {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: 'Sesi Anda telah berakhir. Silakan login kembali.' };
  }

  const photoFile = formData.get('photo_file') as File | null;
  const photoFile2 = formData.get('photo_file_2') as File | null;
  const newMerchantId = crypto.randomUUID();
  let photoUrl: string | null = null;
  let photoUrl2: string | null = null;
  
  if (photoFile && photoFile.size > 0) {
    const result = await uploadMerchantPhoto(supabase, photoFile, newMerchantId);
    if (!result.success) return result;
    photoUrl = result.data;
  }
  if (photoFile2 && photoFile2.size > 0) {
    const result = await uploadMerchantPhoto(supabase, photoFile2, `${newMerchantId}_2`);
    if (!result.success) return result;
    photoUrl2 = result.data;
  }

  const parsed = merchantSchema.safeParse(extractMerchantData(formData, photoUrl, photoUrl2));
  if (!parsed.success) return { success: false, error: parseError(parsed) };

  const data = parsed.data;
  const { error } = await supabase.from('merchants').insert({
    id: newMerchantId,
    ...data,
    notes: data.notes || null,
    photo_url: photoUrl,
    photo_url_2: photoUrl2,
    acquired_by: data.acquired_by || null,
    updated_by: user.id,
  });

  if (error) return { success: false, error: error.message };

  revalidatePath('/merchants');
  revalidatePath('/dashboard');
  return { success: true, data: undefined };
}

export async function updateMerchant(prevState: unknown, formData: FormData): Promise<Result> {
  const supabase = await createClient();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: 'Sesi Anda telah berakhir. Silakan login kembali.' };
  }

  const id = formData.get('id') as string;
  const photoFile = formData.get('photo_file') as File | null;
  const photoFile2 = formData.get('photo_file_2') as File | null;
  const existingPhotoUrl = (formData.get('existing_photo_url') as string) || null;
  const existingPhotoUrl2 = (formData.get('existing_photo_url_2') as string) || null;
  let photoUrl: string | null = existingPhotoUrl;
  let photoUrl2: string | null = existingPhotoUrl2;

  if (photoFile && photoFile.size > 0) {
    const res = await uploadMerchantPhoto(supabase, photoFile, id);
    if (!res.success) return res;
    photoUrl = res.data;
  }
  if (photoFile2 && photoFile2.size > 0) {
    const res = await uploadMerchantPhoto(supabase, photoFile2, `${id}_2`);
    if (!res.success) return res;
    photoUrl2 = res.data;
  }

  const result = updateMerchantSchema.safeParse({
    id,
    ...extractMerchantData(formData, photoUrl, photoUrl2),
  });
  if (!result.success) return { success: false, error: parseError(result) };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _merchantId, ...data } = result.data;
  const { error } = await supabase
    .from('merchants')
    .update({
      ...data,
      notes: data.notes || null,
      photo_url: photoUrl,
      photo_url_2: photoUrl2,
      acquired_by: data.acquired_by || null,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) return { success: false, error: error.message };

  revalidatePath('/merchants');
  revalidatePath('/dashboard');
  return { success: true, data: undefined };
}

export async function archiveMerchant(merchantId: string): Promise<Result> {
  const parsed = z.string().uuid('ID merchant tidak valid').safeParse(merchantId);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || 'ID merchant tidak valid' };
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: 'Sesi Anda telah berakhir. Silakan login kembali.' };
  }

  const { error } = await supabase
    .from('merchants')
    .update({
      is_archived: true,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', parsed.data);

  if (error) return { success: false, error: error.message };

  revalidatePath('/merchants');
  revalidatePath('/dashboard');
  return { success: true, data: undefined };
}
