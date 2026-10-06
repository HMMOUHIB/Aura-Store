import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

export function useMediaQuery(query) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const useIsDesktop = () => useMediaQuery('(min-width: 1024px)');

/** Locks page scroll while an overlay is open. Counted, so stacked overlays release correctly. */
let locks = 0;
export function useScrollLock(active) {
  useEffect(() => {
    if (!active) return;
    locks += 1;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      locks -= 1;
      if (locks <= 0) { locks = 0; document.documentElement.style.overflow = ''; }
    };
  }, [active]);
}

/** Keeps Tab inside `ref` while active, closes on Escape, and gives focus back on close. */
export function useFocusTrap(ref, active, onEscape) {
  const onEsc = useRef(onEscape);
  onEsc.current = onEscape;
  useEffect(() => {
    if (!active || !ref.current) return;
    const node = ref.current;
    const before = document.activeElement;
    const focusables = () => [...node.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
      .filter((el) => el.offsetParent !== null || el === document.activeElement);
    const first = node.querySelector('[data-autofocus]') || focusables()[0] || node;
    requestAnimationFrame(() => first.focus({ preventScroll: true }));
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onEsc.current?.(); return; }
      if (e.key !== 'Tab') return;
      const list = focusables();
      if (!list.length) { e.preventDefault(); return; }
      const [a, z] = [list[0], list[list.length - 1]];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    node.addEventListener('keydown', onKey);
    return () => {
      node.removeEventListener('keydown', onKey);
      if (before && before.focus) before.focus({ preventScroll: true });
    };
  }, [active, ref]);
}

export function useDebounced(value, ms = 200) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Global keyboard shortcut, ignored while typing in a field (unless `allowInInputs`). */
export function useHotkey(test, handler, { allowInInputs = false } = {}) {
  const h = useRef(handler);
  h.current = handler;
  useEffect(() => {
    const onKey = (e) => {
      const t = e.target;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || t.tagName === 'SELECT');
      if (typing && !allowInInputs) return;
      if (test(e)) { e.preventDefault(); h.current(e); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [test, allowInInputs]);
}

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — Aura Store` : 'Aura Store — Define your aura';
  }, [title]);
}

