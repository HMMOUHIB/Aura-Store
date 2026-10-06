import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { load, save } from '../lib/storage.js';
import { get, post } from '../lib/api.js';
import { useSession } from './session.jsx';

const KEY = 'aura-saved-v2';
const WishCtx = createContext(null);

/**
 * Saved pieces. Signed out: kept in this browser. Signed in: kept on the account,
 * and anything saved while signed out is merged in at sign-in.
 */
export function WishlistProvider({ children }) {
  const { user } = useSession();
  const [ids, setIds] = useState(() => load(KEY, []));
  const synced = useRef(null);

  useEffect(() => {
    if (!user) { synced.current = null; return; }
    if (synced.current === user.id) return;
    synced.current = user.id;
    const local = load(KEY, []);
    (local.length ? post('account.php', { action: 'wish_merge', ids: local }) : get('account.php?action=wishlist'))
      .then((r) => { setIds(r.ids); save(KEY, []); })
      .catch(() => {});
  }, [user]);

  useEffect(() => { if (!user) save(KEY, ids); }, [ids, user]);

  const toggle = useCallback((productId) => {
    const has = ids.includes(productId);
    setIds((list) => (has ? list.filter((x) => x !== productId) : [productId, ...list]));
    if (user) {
      post('account.php', { action: has ? 'unwish' : 'wish', productId })
        .then((r) => setIds(r.ids))
        .catch(() => setIds((list) => (has ? [productId, ...list] : list.filter((x) => x !== productId))));
    }
    return !has;
  }, [ids, user]);

  const value = useMemo(() => ({ ids, has: (id) => ids.includes(id), toggle, count: ids.length }), [ids, toggle]);
  return <WishCtx.Provider value={value}>{children}</WishCtx.Provider>;
}

export const useWishlist = () => useContext(WishCtx);
