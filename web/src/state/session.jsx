import { createContext, useCallback, useContext, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post, setCsrf } from '../lib/api.js';
import { BOOT_USER } from '../lib/env.js';

const SessionCtx = createContext(null);

const DEFAULT_SETTINGS = { currency: 'EUR', shippingFee: 8, freeShippingThreshold: 150, lowStockThreshold: 10, storeEmail: 'studio@aurastore.example' };

export function SessionProvider({ children }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      const s = await get('session.php');
      setCsrf(s.csrf);
      return s;
    },
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: true,
    retry: 1,
  });

  const data = q.data;
  const user = data ? data.user : BOOT_USER;

  const setSession = useCallback((patch) => {
    if (patch.csrf) setCsrf(patch.csrf);
    qc.setQueryData(['session'], (old) => ({ ...(old || {}), ...patch }));
  }, [qc]);

  const signOut = useCallback(async () => {
    const r = await post('auth.php', { action: 'logout' });
    setCsrf(r.csrf);
    qc.setQueryData(['session'], (old) => ({ ...(old || {}), user: null, unread: 0, csrf: r.csrf }));
    qc.removeQueries({ queryKey: ['account'] });
    qc.removeQueries({ queryKey: ['admin'] });
  }, [qc]);

  const value = useMemo(() => ({
    user,
    ready: !!data || q.isError,
    error: q.error,
    settings: data?.settings || DEFAULT_SETTINGS,
    unread: data?.unread || 0,
    mailEnabled: data?.mailEnabled ?? true,
    isAdmin: user?.role === 'admin',
    setSession,
    signOut,
    refresh: () => qc.invalidateQueries({ queryKey: ['session'] }),
  }), [user, data, q.isError, q.error, setSession, signOut, qc]);

  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}

export const useSession = () => useContext(SessionCtx);
