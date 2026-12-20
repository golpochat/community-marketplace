'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { PaginatedResult, PaginationMeta } from '@community-marketplace/types';

interface UsePaginatedQueryOptions<T> {
  fetcher: (page: number, limit: number) => Promise<PaginatedResult<T>>;
  limit?: number;
}

export function usePaginatedQuery<T>({ fetcher, limit = 20 }: UsePaginatedQueryOptions<T>) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<T[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedOnceRef = useRef(false);
  const requestIdRef = useRef(0);
  const prevFetcherRef = useRef(fetcher);

  if (prevFetcherRef.current !== fetcher) {
    prevFetcherRef.current = fetcher;
    if (page !== 1) {
      setPage(1);
    }
  }

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    if (!hasLoadedOnceRef.current) {
      setLoading(true);
    }
    setError(null);
    try {
      const result = await fetcher(page, limit);
      if (requestId !== requestIdRef.current) return;
      setData(result.data);
      setMeta(result.meta);
      hasLoadedOnceRef.current = true;
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [fetcher, page, limit]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));

  return {
    page,
    setPage,
    data,
    meta,
    loading,
    error,
    totalPages,
    reload: load,
  };
}
