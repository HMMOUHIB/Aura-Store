import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const UICtx = createContext(null);

export function UIProvider({ children }) {
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const id = useRef(0);

  const dismiss = useCallback((tid) => setToasts((t) => t.filter((x) => x.id !== tid)), []);
  const toast = useCallback((t) => {
    const tid = ++id.current;
    const item = { id: tid, tone: 'default', duration: 4200, ...t };
    setToasts((list) => [...list.slice(-2), item]);
    if (item.duration) setTimeout(() => dismiss(tid), item.duration);
    return tid;
  }, [dismiss]);

  const value = useMemo(() => ({
    cartOpen, openCart: () => setCartOpen(true), closeCart: () => setCartOpen(false),
    searchOpen, openSearch: () => setSearchOpen(true), closeSearch: () => setSearchOpen(false),
    menuOpen, setMenuOpen,
    toasts, toast, dismiss,
  }), [cartOpen, searchOpen, menuOpen, toasts, toast, dismiss]);

  return <UICtx.Provider value={value}>{children}</UICtx.Provider>;
}

export const useUI = () => useContext(UICtx);
