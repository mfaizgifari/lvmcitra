'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useRef, useState, useTransition } from 'react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export function FilterControls() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [searchValue, setSearchValue] = useState(searchParams.get('search') || '');
  const searchTimeout = useRef<NodeJS.Timeout | null>(null);

  const updateParams = useCallback(
    (key: string, value: string | null) => {
      startTransition(() => {
        const params = new URLSearchParams(searchParams.toString());
        if (value && value !== 'all') {
          params.set(key, value);
        } else {
          params.delete(key);
        }
        router.push(`/merchants?${params.toString()}`);
      });
    },
    [router, searchParams, startTransition]
  );

  // Debounced search — properly clears previous timeout
  const handleSearch = useCallback(
    (value: string) => {
      setSearchValue(value);
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
      searchTimeout.current = setTimeout(() => {
        updateParams('search', value);
      }, 400);
    },
    [updateParams]
  );

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      {/* Search */}
      {/* ponytail: search container expanded to full-width on mobile */}
      <div className="relative flex-1 w-full sm:max-w-sm">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <Input
          id="merchant-search"
          placeholder="Cari nama toko atau pemilik..."
          value={searchValue}
          onChange={(e) => handleSearch(e.target.value)}
          className="pl-10 h-10 bg-white border-slate-200"
        />
        {isPending && (
          <svg
            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-slate-400"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
      </div>

      {/* Status Filter */}
      <Select
        defaultValue={searchParams.get('status') || 'all'}
        onValueChange={(value) => updateParams('status', value)}
      >
        <SelectTrigger id="status-filter" className="w-full sm:w-[160px] h-10 bg-white border-slate-200">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Semua Status</SelectItem>
          <SelectItem value="ACQUIRED">Acquired</SelectItem>
          <SelectItem value="NOT_ACQUIRED">Not Acquired</SelectItem>
        </SelectContent>
      </Select>

      {/* Distance Filter */}
      <Select
        defaultValue={searchParams.get('distance') || 'all'}
        onValueChange={(value) => updateParams('distance', value)}
      >
        <SelectTrigger id="distance-filter" className="w-full sm:w-[160px] h-10 bg-white border-slate-200">
          <SelectValue placeholder="Jarak" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Semua Jarak</SelectItem>
          <SelectItem value="lt1">&lt; 1 KM</SelectItem>
          <SelectItem value="1to5">1 - 5 KM</SelectItem>
          <SelectItem value="gt5">&gt; 5 KM</SelectItem>
        </SelectContent>
      </Select>

      {/* Sort */}
      <Select
        defaultValue={searchParams.get('sort') || 'distance_asc'}
        onValueChange={(value) => updateParams('sort', value)}
      >
        <SelectTrigger id="sort-select" className="w-full sm:w-[180px] h-10 bg-white border-slate-200">
          <SelectValue placeholder="Urutkan" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="distance_asc">Jarak: Terdekat</SelectItem>
          <SelectItem value="distance_desc">Jarak: Terjauh</SelectItem>
          <SelectItem value="name_asc">Nama: A-Z</SelectItem>
          <SelectItem value="name_desc">Nama: Z-A</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
