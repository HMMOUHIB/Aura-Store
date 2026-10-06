import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import { load, save } from '../lib/storage.js';
import { useCatalog } from './catalog.js';
import { track } from '../lib/track.js';

const KEY = 'aura-bag-v2';
const CartCtx = createContext(null);
const keyOf = (id, size, color) => `${id}|${size || ''}|${color || ''}`;

function reducer(items, action) {
  switch (action.type) {
    case 'add': {
      const { id, slug, size, color, qty, max } = action;
      const key = keyOf(id, size, color);
      const found = items.find((i) => i.key === key);
      if (found) return items.map((i) => (i.key === key ? { ...i, qty: Math.min(max, i.qty + qty, 10) } : i));
      return [{ key, id, slug, size, color, qty: Math.min(qty, max, 10), addedAt: Date.now() }, ...items];
    }
    case 'qty':
      return items.map((i) => (i.key === action.key ? { ...i, qty: Math.max(1, Math.min(10, action.qty)) } : i));
    case 'remove':
      return items.filter((i) => i.key !== action.key);
    case 'restore':
      return action.item ? [action.item, ...items.filter((i) => i.key !== action.item.key)] : items;
    case 'clear':
      return [];
    default:
      return items;
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, null, () => load(KEY, []));
  const [bump, setBump] = useState(0);
  const [lastAdded, setLastAdded] = useState(null);
  const { byId, isLoading, products } = useCatalog();

  useEffect(() => { save(KEY, items); }, [items]);

  // join with today's catalog: retired pieces drop out, quantities never exceed stock
  const lines = useMemo(() => {
    if (isLoading && !products.length) return [];
    return items.flatMap((i) => {
      const p = byId.get(i.id);
      if (!p) return [];
      const qty = Math.min(i.qty, Math.max(p.stock, 0) || i.qty);
      return [{ ...i, qty, product: p, price: p.price, lineTotal: p.price * qty, unavailable: p.stockStatus === 'out' || p.stock < i.qty }];
    });
  }, [items, byId, isLoading, products.length]);

  const add = useCallback((product, { size, color, qty = 1 } = {}) => {
    dispatch({ type: 'add', id: product.id, slug: product.slug, size, color, qty, max: Math.max(1, product.stock) });
    setLastAdded({ product, size, color, at: Date.now() });
    setBump((b) => b + 1);
    track('add_to_cart');
  }, []);

  const value = useMemo(() => ({
    items,
    lines,
    count: lines.reduce((s, l) => s + l.qty, 0),
    subtotal: lines.reduce((s, l) => s + l.lineTotal, 0),
    bump,
    lastAdded,
    add,
    setQty: (key, qty) => dispatch({ type: 'qty', key, qty }),
    remove: (key) => {
      const item = items.find((i) => i.key === key);
      dispatch({ type: 'remove', key });
      return () => dispatch({ type: 'restore', item });
    },
    clear: () => dispatch({ type: 'clear' }),
    // what the server needs to price it
    payload: lines.map((l) => ({ id: l.id, qty: l.qty, size: l.size, color: l.color })),
  }), [items, lines, bump, lastAdded, add]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export const useCart = () => useContext(CartCtx);
