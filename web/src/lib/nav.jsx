import { forwardRef, useCallback } from 'react';
import { Link as RLink, NavLink as RNavLink, useNavigate as useRNavigate } from 'react-router-dom';

/*
 * Every navigation runs through the browser's View Transitions API (Chrome, Edge, Safari 18,
 * Firefox 144+): the outgoing page and the incoming one are snapshotted and blended on the
 * compositor, and elements that share a `view-transition-name` (a product image on a card and the
 * same image on the product page) morph from one position to the other. Browsers without the API
 * simply navigate instantly.
 */
export const Link = forwardRef(function Link(props, ref) {
  return <RLink ref={ref} viewTransition {...props} />;
});

export const NavLink = forwardRef(function NavLink(props, ref) {
  return <RNavLink ref={ref} viewTransition {...props} />;
});

export function useNavigate() {
  const nav = useRNavigate();
  return useCallback((to, opts) => (typeof to === 'number' ? nav(to) : nav(to, { viewTransition: true, ...opts })), [nav]);
}

/** Marks one element as the shared "hero" of the next transition (e.g. the clicked product image). */
export function markShared(el, name = 'product-media') {
  if (!el || !document.startViewTransition) return;
  document.querySelectorAll(`[data-vt="${name}"]`).forEach((n) => { n.style.viewTransitionName = ''; n.removeAttribute('data-vt'); });
  el.style.viewTransitionName = name;
  el.setAttribute('data-vt', name);
}
