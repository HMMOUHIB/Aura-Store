import { useEffect } from 'react';
import { ScrollRestoration, useLocation, useOutlet } from 'react-router-dom';
import '../styles/store.css';
import '../styles/swag.css';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import MobileMenu from '../components/layout/MobileMenu.jsx';
import SkyBackdrop from '../components/layout/SkyBackdrop.jsx';
import Assistant from '../components/assistant/Assistant.jsx';
import CartDrawer from '../components/cart/CartDrawer.jsx';
import SearchOverlay from '../components/search/SearchOverlay.jsx';
import Toaster from '../components/ui/Toaster.jsx';
import { useUI } from '../state/ui.jsx';
import { useHotkey } from '../hooks/index.js';
import { track } from '../lib/track.js';

const isSearchKey = (e) => (e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !e.metaKey && !e.ctrlKey);

export default function StoreLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const ui = useUI();
  useHotkey(isSearchKey, () => ui.openSearch());

  useEffect(() => { track('visit'); }, []);
  // storefront look (pill buttons, silver titles); the admin keeps its own
  useEffect(() => {
    document.body.classList.add('theme-swag');
    return () => document.body.classList.remove('theme-swag');
  }, []);
  // a route change closes whatever was open
  useEffect(() => { ui.closeCart(); ui.closeSearch(); ui.setMenuOpen(false); }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // the account area animates its own sub-pages
  const key = location.pathname.startsWith('/account') ? '/account' : location.pathname;

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <SkyBackdrop peaks={location.pathname !== '/'} />
      <Header />
      {/* page changes animate through the View Transitions API (see lib/nav.jsx and the ::view-transition rules) */}
      <main id="main" tabIndex={-1} key={key}>{outlet}</main>
      <Footer />
      <MobileMenu />
      <CartDrawer />
      <SearchOverlay />
      <Assistant className={location.pathname.startsWith('/product/') ? 'is-raised' : undefined} />
      <Toaster />
      {/* listing pages remember their position by path; every fresh page load has the key "default",
          so those are keyed by path too, or one page would open at another's scroll position */}
      <ScrollRestoration getKey={(loc) => (loc.pathname.startsWith('/shop') || loc.pathname.startsWith('/collections/') || loc.key === 'default' ? loc.pathname : loc.key)} />
    </>
  );
}
