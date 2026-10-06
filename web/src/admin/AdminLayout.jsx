import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation, useOutlet } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { m, AnimatePresence } from 'motion/react';
import {
  LayoutGrid, LineChart, Shirt, Layers, Package, Users, Boxes, BadgePercent, Settings as Cog, Search, Store, LogOut, Menu, X, CornerDownLeft,
} from 'lucide-react';
import '../styles/admin.css';
import { Link, NavLink, useNavigate } from '../lib/nav.jsx';
import { useSession } from '../state/session.jsx';
import { useUI } from '../state/ui.jsx';
import { useAdmin } from './api.js';
import { useDebounced, useFocusTrap, useHotkey, useScrollLock, useTitle } from '../hooks/index.js';
import { Kbd, Mark, Skeleton } from '../components/ui/index.jsx';
import Toaster from '../components/ui/Toaster.jsx';
import Assistant from '../components/assistant/Assistant.jsx';
import { cx, initials, money } from '../lib/format.js';
import { ease } from '../motion/tokens.js';

const NAV = [
  { to: '/admin', end: true, icon: LayoutGrid, label: 'Overview' },
  { to: '/admin/analytics', icon: LineChart, label: 'Analytics' },
  { to: '/admin/orders', icon: Package, label: 'Orders', badge: 'pending' },
  { to: '/admin/products', icon: Shirt, label: 'Products' },
  { to: '/admin/collections', icon: Layers, label: 'Collections' },
  { to: '/admin/inventory', icon: Boxes, label: 'Inventory', badge: 'low' },
  { to: '/admin/customers', icon: Users, label: 'Customers' },
  { to: '/admin/promotions', icon: BadgePercent, label: 'Promotions' },
  { to: '/admin/settings', icon: Cog, label: 'Settings' },
];

function Sidebar({ onNavigate, counts }) {
  return (
    <nav className="cc-nav" aria-label="Command Center">
      <ul>
        {NAV.map((n) => (
          <li key={n.to}>
            <NavLink to={n.to} end={n.end} onClick={onNavigate} className={({ isActive }) => cx('cc-link', isActive && 'is-active')}>
              {({ isActive }) => (
                <>
                  {isActive && <m.span layoutId="cc-active" className="cc-link-bg" transition={{ duration: 0.35, ease: ease.out }} />}
                  <n.icon size={17} strokeWidth={1.6} />
                  <span className="cc-link-label">{n.label}</span>
                  {n.badge && counts[n.badge] > 0 && <span className={cx('cc-link-badge num', n.badge === 'low' && 'is-warn')}>{counts[n.badge]}</span>}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** ⌘K: jump to a page, a product, an order or a customer. */
function CommandPalette({ onClose }) {
  const ref = useRef(null);
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const dq = useDebounced(q, 160);
  useFocusTrap(ref, true, onClose);
  useScrollLock(true);
  const search = useAdmin('search', { q: dq }, { enabled: dq.trim().length >= 2 });
  const items = useMemo(() => {
    const t = q.trim().toLowerCase();
    const pages = NAV.filter((n) => !t || n.label.toLowerCase().includes(t)).map((n) => ({ key: n.to, group: 'Go to', label: n.label, to: n.to, icon: n.icon }));
    const d = search.data || {};
    const prods = (d.products || []).map((p) => ({ key: `p${p.id}`, group: 'Products', label: p.name, sub: `${p.sku || ''} · ${p.stock} in stock`, to: `/admin/products/${p.id}` }));
    const orders = (d.orders || []).map((o) => ({ key: `o${o.id}`, group: 'Orders', label: `AU-${String(o.id).padStart(5, '0')}`, sub: `${o.name || 'Deleted account'} · ${o.status} · ${money(o.total_price)}`, to: `/admin/orders/${o.id}` }));
    const cust = (d.customers || []).map((c) => ({ key: `c${c.id}`, group: 'Customers', label: c.name, sub: c.email, to: `/admin/customers/${c.id}` }));
    return t.length >= 2 ? [...prods, ...orders, ...cust, ...pages] : pages;
  }, [q, search.data]);
  useEffect(() => setActive(0), [q]);
  const go = (to) => { onClose(); navigate(to); };

  return createPortal(
    <m.div className="cmdk" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
      <button type="button" className="cmdk-scrim" aria-label="Close" tabIndex={-1} onClick={onClose} />
      <m.div ref={ref} className="cmdk-panel" role="dialog" aria-modal="true" aria-label="Command palette"
        initial={{ y: -12, scale: 0.98 }} animate={{ y: 0, scale: 1 }} transition={{ duration: 0.25, ease: ease.out }}>
        <div className="cmdk-bar">
          <Search size={18} />
          <input data-autofocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, orders, customers or jump to a page"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
              if (e.key === 'Enter' && items[active]) go(items[active].to);
            }} />
          <Kbd>Esc</Kbd>
        </div>
        <ul className="cmdk-list" role="listbox">
          {items.length === 0 && <li className="cmdk-none body-sm muted">{search.isFetching ? 'Searching…' : `Nothing matches “${q}”.`}</li>}
          {items.map((it, i) => (
            <li key={it.key} role="option" aria-selected={i === active}>
              {(i === 0 || items[i - 1].group !== it.group) && <p className="meta cmdk-group">{it.group}</p>}
              <button type="button" className={cx('cmdk-item', i === active && 'is-active')} onMouseEnter={() => setActive(i)} onClick={() => go(it.to)}>
                {it.icon ? <it.icon size={16} /> : <span className="cmdk-dot" />}
                <span className="grow"><span>{it.label}</span>{it.sub && <span className="body-sm muted"> {it.sub}</span>}</span>
                {i === active && <CornerDownLeft size={14} className="dim" />}
              </button>
            </li>
          ))}
        </ul>
      </m.div>
    </m.div>,
    document.body,
  );
}

export default function AdminLayout() {
  const { user, ready, isAdmin, signOut } = useSession();
  const { pathname } = useLocation();
  const outlet = useOutlet();
  const navigate = useNavigate();
  const ui = useUI();
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const drawerRef = useRef(null);
  useFocusTrap(drawerRef, drawer, () => setDrawer(false));
  const nav = useAdmin('overview', { range: '7d' }, { enabled: isAdmin, staleTime: 60_000 });
  useHotkey((e) => e.key === 'k' && (e.metaKey || e.ctrlKey), () => setPalette(true), { allowInInputs: true });
  useTitle('Command Center');
  useEffect(() => { setDrawer(false); }, [pathname]);
  useScrollLock(drawer);

  if (ready && !user) return <Navigate to={`/signin?next=${encodeURIComponent(pathname)}`} replace />;
  if (ready && !isAdmin) {
    return (
      <div className="cc-denied">
        <Mark size={44} />
        <h1 className="h2">This area is for the store team</h1>
        <p className="muted">You’re signed in as {user?.name}. The Command Center is only open to admin accounts.</p>
        <Link to="/" className="btn btn--primary btn--md"><span className="btn-label">Back to the store</span></Link>
      </div>
    );
  }
  if (!user) return <div className="cc-boot"><Skeleton style={{ width: 220, height: 18 }} /></div>;

  const counts = { pending: (nav.data?.statusCounts?.Pending || 0) + (nav.data?.statusCounts?.Processing || 0), low: nav.data?.lowStock?.length || 0 };
  const demo = nav.data?.demo?.active;
  const current = NAV.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)));

  const side = (
    <>
      <Link to="/admin" className="cc-brand">
        <Mark size={24} />
        <span><span className="cc-brand-word">Aura</span><span className="meta">Command Center</span></span>
      </Link>
      <button type="button" className="cc-search-btn" onClick={() => setPalette(true)}>
        <Search size={15} /><span>Search</span><Kbd>⌘K</Kbd>
      </button>
      <Sidebar counts={counts} onNavigate={() => setDrawer(false)} />
      <div className="cc-side-foot">
        <Link to="/" className="cc-link"><Store size={17} strokeWidth={1.6} /><span className="cc-link-label">View the store</span></Link>
        <button type="button" className="cc-link" onClick={async () => { await signOut(); ui.toast({ title: 'Signed out' }); navigate('/'); }}>
          <LogOut size={17} strokeWidth={1.6} /><span className="cc-link-label">Sign out</span>
        </button>
        <div className="cc-me">
          <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
          <span className="grow"><span className="cc-me-name truncate">{user.name}</span><span className="meta truncate">Admin</span></span>
        </div>
      </div>
    </>
  );

  return (
    <div className="cc">
      <a className="skip-link" href="#cc-main">Skip to content</a>
      <aside className="cc-side">{side}</aside>
      <AnimatePresence>
        {drawer && (
          <>
            <m.div className="overlay-backdrop cc-drawer-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <m.aside ref={drawerRef} className="cc-side cc-side--drawer" role="dialog" aria-modal="true" aria-label="Navigation"
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ duration: 0.38, ease: ease.out }}>
              <button type="button" className="icon-btn cc-drawer-close" onClick={() => setDrawer(false)} aria-label="Close menu"><X size={18} /></button>
              {side}
            </m.aside>
          </>
        )}
      </AnimatePresence>
      <div className="cc-main">
        <header className="cc-top">
          <button type="button" className="icon-btn cc-menu" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu size={19} /></button>
          <p className="cc-crumb"><span className="dim">Command Center</span><span className="dim">/</span><span>{current?.label || 'Overview'}</span></p>
          <div className="cc-top-actions">
            {demo && <Link to="/admin/settings#demo" className="cc-demo" title="This store is showing demo data. Manage it in Settings.">Demo data</Link>}
            <button type="button" className="icon-btn" onClick={() => setPalette(true)} aria-label="Search"><Search size={18} /></button>
          </div>
        </header>
        <main id="cc-main" className="cc-content" tabIndex={-1}>
          <m.div key={pathname.split('/').slice(0, 3).join('/')} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: ease.out }}>
            {outlet}
          </m.div>
        </main>
      </div>
      <AnimatePresence>{palette && <CommandPalette key="cmdk" onClose={() => setPalette(false)} />}</AnimatePresence>
      <Assistant surface="admin" />
      <Toaster />
    </div>
  );
}
