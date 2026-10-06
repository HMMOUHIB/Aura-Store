import { Navigate, useLocation, useOutlet } from 'react-router-dom';
import { NavLink, useNavigate } from '../../lib/nav.jsx';
import { m } from 'motion/react';
import { LogOut, LayoutGrid, Package, Inbox, Settings, Heart, Gauge } from 'lucide-react';
import { useSession } from '../../state/session.jsx';
import { useUI } from '../../state/ui.jsx';
import { Skeleton } from '../../components/ui/index.jsx';
import { initials, cx } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';

export default function AccountLayout() {
  const { user, ready, unread, signOut, isAdmin } = useSession();
  const { pathname } = useLocation();
  const outlet = useOutlet();
  const navigate = useNavigate();
  const ui = useUI();
  if (ready && !user) return <Navigate to={`/signin?next=${encodeURIComponent(pathname)}`} replace />;
  if (!user) return <div className="wrap section"><Skeleton style={{ height: 300 }} /></div>;

  const links = [
    { to: '/account', end: true, icon: LayoutGrid, label: 'Overview' },
    { to: '/account/orders', icon: Package, label: 'Orders' },
    { to: '/wishlist', icon: Heart, label: 'Saved' },
    { to: '/account/inbox', icon: Inbox, label: 'Inbox', badge: unread },
    { to: '/account/settings', icon: Settings, label: 'Settings' },
  ];
  return (
    <div className="wrap account">
      <aside className="account-side">
        <div className="account-me">
          <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
          <span><span className="h4 truncate">{user.name}</span><span className="body-sm muted truncate">{user.email}</span></span>
        </div>
        <nav className="account-nav" aria-label="Account">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => cx('account-link', isActive && 'is-active')}>
              {({ isActive }) => (
                <>
                  {isActive && <m.span layoutId="account-active" className="account-link-bg" transition={{ duration: 0.35, ease: ease.out }} />}
                  <l.icon size={16} strokeWidth={1.6} /> <span>{l.label}</span>
                  {l.badge > 0 && <span className="account-badge num">{l.badge}</span>}
                </>
              )}
            </NavLink>
          ))}
          {isAdmin && <NavLink to="/admin" className="account-link"><Gauge size={16} strokeWidth={1.6} /> <span>Command Center</span></NavLink>}
          <button type="button" className="account-link" onClick={async () => { await signOut(); ui.toast({ title: 'Signed out', message: 'See you soon.' }); navigate('/'); }}>
            <LogOut size={16} strokeWidth={1.6} /> <span>Sign out</span>
          </button>
        </nav>
      </aside>
      <div className="account-main">
        <m.div key={pathname} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: ease.out }}>
          {outlet}
        </m.div>
      </div>
    </div>
  );
}
