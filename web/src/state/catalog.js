import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { get } from '../lib/api.js';

/** The whole catalog, loaded once and shared by every page (filtering and search happen in the browser). */
export function useCatalog() {
  const q = useQuery({
    queryKey: ['catalog'],
    queryFn: () => get('catalog.php'),
    staleTime: 60_000,
  });
  const maps = useMemo(() => {
    const d = q.data;
    if (!d) return null;
    const byId = new Map(d.products.map((p) => [p.id, p]));
    const bySlug = new Map(d.products.map((p) => [p.slug, p]));
    const collection = Object.fromEntries(d.collections.map((c) => [c.slug, c]));
    const category = Object.fromEntries(d.categories.map((c) => [c.slug, c]));
    const bestsellers = d.bestsellers.map((id) => byId.get(id)).filter(Boolean);
    return { byId, bySlug, collection, category, bestsellers };
  }, [q.data]);

  return {
    isLoading: q.isLoading,
    isError: q.isError,
    error: q.error,
    refetch: q.refetch,
    products: q.data?.products || [],
    collections: q.data?.collections || [],
    categories: q.data?.categories || [],
    ...(maps || { byId: new Map(), bySlug: new Map(), collection: {}, category: {}, bestsellers: [] }),
  };
}

export const colorFamily = (hex = '#000000') => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max - min < 24) return l < 70 ? 'Black' : l < 170 ? 'Grey' : 'White';
  if (b > r && b > g) return 'Violet';
  return l > 150 ? 'White' : 'Grey';
};
