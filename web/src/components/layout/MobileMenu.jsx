import { Link } from '../../lib/nav.jsx';
import { m } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { Drawer, DrawerHeader } from '../ui/Overlay.jsx';
import { useUI } from '../../state/ui.jsx';
import { useCatalog } from '../../state/catalog.js';
import { useSession } from '../../state/session.jsx';
import { useWishlist } from '../../state/wishlist.jsx';
import { ease } from '../../motion/tokens.js';

export default function MobileMenu() {
  const ui = useUI();
  const { categories, collections } = useCatalog();
  const { user, isAdmin } = useSession();
  const wish = useWishlist();
  const close = () => ui.setMenuOpen(false);
  const big = [
    { to: '/shop', label: 'Shop all' },
    { to: '/collections/afterdark', label: 'New: Afterdark' },
    { to: '/collections', label: 'Collections' },
    { to: '/about', label: 'Studio' },
  ];
  return (
    <Drawer open={ui.menuOpen} onClose={close} label="Menu" side="left" className="menu-drawer">
      <DrawerHeader title="Menu" onClose={close} />
      <nav className="menu-body" aria-label="Mobile">
        <ul className="menu-big">
          {big.map((l, i) => (
            <m.li key={l.to} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.05, duration: 0.5, ease: ease.out }}>
              <Link to={l.to} onClick={close}>{l.label}</Link>
            </m.li>
          ))}
        </ul>
        <div className="menu-cols">
          <div>
            <p className="meta">Categories</p>
            <ul>{categories.map((c) => <li key={c.slug}><Link to={`/shop/${c.slug}`} onClick={close}>{c.name}</Link></li>)}</ul>
          </div>
          <div>
            <p className="meta">Collections</p>
            <ul>{collections.map((c) => <li key={c.slug}><Link to={`/collections/${c.slug}`} onClick={close}>{c.name}</Link></li>)}</ul>
          </div>
        </div>
        <ul className="menu-foot">
          <li><Link to={isAdmin ? '/admin' : user ? '/account' : '/signin'} onClick={close}>{isAdmin ? 'Command Center' : user ? `Account · ${user.name.split(' ')[0]}` : 'Sign in or create an account'} <ArrowUpRight size={15} /></Link></li>
          <li><Link to="/wishlist" onClick={close}>Saved pieces {wish.count ? `(${wish.count})` : ''} <ArrowUpRight size={15} /></Link></li>
          <li><Link to="/help" onClick={close}>Help &amp; sizing <ArrowUpRight size={15} /></Link></li>
        </ul>
      </nav>
    </Drawer>
  );
}
