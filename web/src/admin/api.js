import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { get, post } from '../lib/api.js';
import { useUI } from '../state/ui.jsx';

/** GET api/admin.php?action=… with params; keeps the previous result on screen while refetching. */
export function useAdmin(action, params = {}, opts = {}) {
  const qs = new URLSearchParams({ action, ...Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null)) });
  return useQuery({
    queryKey: ['admin', action, params],
    queryFn: () => get(`admin.php?${qs}`),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    ...opts,
  });
}

/** POST an admin action; on success refresh admin data (and the storefront catalog) and toast. */
export function useAdminAction(action, { success, invalidate = ['admin'], onSuccess } = {}) {
  const qc = useQueryClient();
  const ui = useUI();
  return useMutation({
    mutationFn: (body) => post('admin.php', { action, ...body }),
    onSuccess: (r, vars) => {
      for (const k of invalidate) qc.invalidateQueries({ queryKey: [k] });
      qc.invalidateQueries({ queryKey: ['catalog'] });
      const msg = typeof success === 'function' ? success(r, vars) : success;
      if (r?.message || msg) ui.toast({ title: msg || 'Saved', message: r?.message });
      onSuccess?.(r, vars);
    },
    onError: (e) => ui.toast({ title: 'That didn’t work', message: e.message, tone: 'error', duration: 6000 }),
  });
}
