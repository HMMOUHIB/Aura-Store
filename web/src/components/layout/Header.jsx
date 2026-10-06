import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Link, NavLink } from '../../lib/nav.jsx';
import { m, AnimatePresence, useAnimationControls } from 'motion/react';
import { Search, User, Heart, Menu, ArrowUpRight } from 'lucide-react';
import { Logo, IconButton, Kbd } from '../ui/index.jsx';
import { useUI } from '../../state/ui.jsx';
import { useCart } from '../../state/cart.jsx';
import { useWishlist } from '../../state/wishlist.jsx';
import { useSession } from '../../state/session.jsx';
import { useCatalog } from '../../state/catalog.js';
import { cx, money } from '../../lib/format.js';
import { dur, ease } from '../../motion/tokens.js';
import { PieceImg } from '../product/PieceImg.jsx';

/** Solid after the first screenful; slides away while scrolling down, returns on the way up. */
function useHeaderState(pathname) {
  const [state, setState] = useState({ solid: false, hidden: false });
  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        // clear over the top of the page, solid as soon as content slides under it
        const solid = y > 40;
        const hidden = y > 420 && y > last + 2;
        const shown = y < last - 2;
        setState((s) => {
          const next = { solid, hidden: hidden ? true : shown ? false : s.hidden };
          return next.solid === s.solid && next.hidden === s.hidden ? s : next;
        });
        last = y;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [pathname]);
  return state;
}

export default function Header() {
  const { pathname } = useLocation();
  const { solid, hidden } = useHeaderState(pathname);
  const ui = useUI();
  const cart = useCart();
  const wish = useWishlist();
  const { user, isAdmin } = useSession();
  const [mega, setMega] = useState(false);
  const overHero = pathname === '/' && !solid;
  const bag = useAnimationControls();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    bag.start({ scale: [1, 1.18, 1], transition: { duration: 0.42, ease: ease.out } });
  }, [cart.bump, bag]);

  useEffect(() => { setMega(false); }, [pathname]);

  return (
    <header
      className={cx('site-header', solid && 'is-solid', overHero && 'is-over-hero', hidden && !mega && !ui.cartOpen && 'is-hidden')}
      onMouseLeave={() => setMega(false)}
    >
      <div className="wrap header-row">
        <button type="button" className="icon-btn header-menu-btn" aria-label="Open menu" onClick={() => ui.setMenuOpen(true)}>
          <Menu size={20} strokeWidth={1.6} />
        </button>

        <Link to="/" className="header-logo" aria-label="Aura Store home"><Logo /></Link>

        <nav className="header-nav" aria-label="Main">
          <NavLink to="/collections/afterdark" className={({ isActive }) => cx('nav-link', isActive && 'is-active')} onMouseEnter={() => setMega(false)}>
            New &amp; Featured
          </NavLink>
          <button
            type="button"
            className={cx('nav-link', (mega || pathname.startsWith('/shop')) && 'is-active')}
            aria-expanded={mega}
            aria-controls="mega-menu"
            onMouseEnter={() => setMega(true)}
            onClick={() => setMega((v) => !v)}
          >
            Shop
          </button>
          <NavLink to="/collections" end className={({ isActive }) => cx('nav-link', isActive && 'is-active')} onMouseEnter={() => setMega(false)}>Collections</NavLink>
          <NavLink to="/about" className={({ isActive }) => cx('nav-link', isActive && 'is-active')} onMouseEnter={() => setMega(false)}>Studio</NavLink>
        </nav>

        <div className="header-actions">
          <button type="button" className="header-search" onClick={ui.openSearch} aria-label="Search the store">
            <Search size={17} strokeWidth={1.6} />
            <span className="header-search-label">Search</span>
            <Kbd>⌘K</Kbd>
          </button>
          <IconButton label="Search" className="header-search-icon" onClick={ui.openSearch}><Search size={19} strokeWidth={1.6} /></IconButton>
          <IconButton label={user ? 'Your account' : 'Sign in'} to={isAdmin ? '/admin' : user ? '/account' : '/signin'} className="hide-phone">
            <User size={19} strokeWidth={1.6} />
          </IconButton>
          <IconButton label="Saved pieces" to="/wishlist" badge={wish.count || null} className="hide-phone">
            <Heart size={19} strokeWidth={1.6} />
          </IconButton>
          <m.button type="button" className="bag-btn" animate={bag} onClick={ui.openCart} aria-label={`Bag, ${cart.count} ${cart.count === 1 ? 'item' : 'items'}`}>
            <span className="bag-label">Bag</span>
            <span className="bag-count num" aria-hidden="true">
              <AnimatePresence mode="popLayout" initial={false}>
                <m.span key={cart.count} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: dur.micro }}>
                  {cart.count}
                </m.span>
              </AnimatePresence>
            </span>
          </m.button>
        </div>
      </div>
      <AnimatePresence>{mega && <MegaMenu onClose={() => setMega(false)} />}</AnimatePresence>
    </header>
  );
}

function MegaMenu({ onClose }) {
  const { categories, collections, products, bySlug } = useCatalog();
  const featured = bySlug.get('afterdark-leather-jacket') || products[0];
  const count = (cat) => products.filter((p) => p.category === cat).length;
  return (
    <m.div
      id="mega-menu"
      className="mega"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
      transition={{ duration: dur.std, ease: ease.out }}
    >
      <div className="wrap mega-grid">
        <div>
          <p className="meta mega-title">Categories</p>
          <ul className="mega-list">
            <li><Link to="/shop" onClick={onClose}>Everything <span className="dim num">{products.length}</span></Link></li>
            {categories.map((c) => (
              <li key={c.slug}><Link to={`/shop/${c.slug}`} onClick={onClose}>{c.name} <span className="dim num">{count(c.slug)}</span></Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="meta mega-title">Collections</p>
          <ul className="mega-list">
            {collections.map((c) => (
              <li key={c.slug}>
                <Link to={`/collections/${c.slug}`} onClick={onClose}>
                  <span className="mega-dot" style={{ background: c.accent }} aria-hidden="true" />
                  {c.name} <span className="dim num">{c.number}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="meta mega-title">Quick links</p>
          <ul className="mega-list mega-list--small">
            <li><Link to="/shop?sort=new" onClick={onClose}>New in</Link></li>
            <li><Link to="/shop?sort=best" onClick={onClose}>Bestsellers</Link></li>
            <li><Link to="/shop?sale=1" onClick={onClose}>On sale</Link></li>
            <li><Link to="/help#sizing" onClick={onClose}>Size guide</Link></li>
          </ul>
        </div>
        {featured && (
          <Link to={`/product/${featured.slug}`} className="mega-feature" onClick={onClose}>
            <PieceImg product={featured} ratio="4 / 5" sizes="280px" />
            <span className="mega-feature-text">
              <span className="meta">Drop 04 · Afterdark</span>
              <span className="h4">{featured.name}</span>
              <span className="body-sm muted num">{money(featured.price)}</span>
            </span>
            <ArrowUpRight size={18} className="mega-feature-arrow" />
          </Link>
        )}
      </div>
    </m.div>
  );
}
