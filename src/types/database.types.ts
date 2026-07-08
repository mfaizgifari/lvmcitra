// Type definitions for LVM Citra Raya database

export type MerchantStatus = 'ACQUIRED' | 'NOT_ACQUIRED';


export interface Profile {
  id: string;
  full_name: string;
  role: string;
  updated_at: string;
}

export interface Merchant {
  id: string;
  name: string;
  address: string;
  owner_name: string;
  contact_no: string;
  status: MerchantStatus;
  distance_km: number;

  photo_url: string | null;
  photo_url_2: string | null;
  acquired_by: string | null;
  notes: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
  updated_by: string | null;
}

export interface MerchantWithProfile extends Merchant {
  profiles: {
    full_name: string;
  } | null;
}

export interface MerchantFormData {
  name: string;
  address: string;
  owner_name: string;
  contact_no: string;
  status: MerchantStatus;
  distance_km: number;
  photo_url?: string;
  photo_url_2?: string;
  acquired_by?: string;
  notes?: string;
}

export interface DashboardStats {
  totalMerchants: number;
  acquiredMerchants: number;
  notAcquiredMerchants: number;
  acquisitionRate: number;
  targetProgress: number;
}

export interface MonthlyTarget {
  id: string;
  year: number;
  month: number;
  target: number;
  set_by: string | null;
  created_at: string;
}


