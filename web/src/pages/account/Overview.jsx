import { useLocation } from 'react-router-dom';
import { Link } from '../../lib/nav.jsx';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { get } from '../../lib/api.js';
import { useTitle } from '../../hooks/index.js';
import { useCatalog } from '../../state/catalog.js';
import { useWishlist } from '../../state/wishlist.jsx';
import { StatusTracker, StatusBadge } from '../../components/account/OrderBits.jsx';
import { Button, EmptyState, ErrorState, Skeleton } from '../../components/ui/index.jsx';
import { Img } from '../../components/ui/Img.jsx';
import { money, dateMonth, dateShort, timeAgo, cx } from '../../lib/format.js';
import { Counter } from '../../motion/index.jsx';

export default function Overview() {
  useTitle('Your account');
  const { state } = useLocation();
  const q = useQuery({ queryKey: ['account', 'overview'], queryFn: () => get('account.php?action=overview') });
  const inbox = useQuery({ queryKey: ['account', 'inbox'], queryFn: () => get('account.php?action=inbox') });
  const wish = useWishlist();
  const { byId } = useCatalog();
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const d = q.data;
  const hour = new Date().getHours();
  const hello = hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const saved = wish.ids.map((id) => byId.get(id)).filter(Boolean).slice(0, 4);

  return (
    <div className="acc-overview">
      <header className="acc-head">
        <p className="meta">{d ? `Member since ${dateMonth(d.memberSince)}` : ' '}</p>
        <h1 className="h1">{state?.welcome ? 'Welcome to Aura' : hello}{d ? `, ${d.user.name.split(' ')[0]}` : ''}.</h1>
      </header>

      <dl className="acc-stats">
        <div><dt className="meta">Orders</dt><dd className="h2 num">{d ? <Counter value={d.orders} /> : <Skeleton style={{ width: 40, height: 28 }} />}</dd></div>
        <div><dt className="meta">Spent</dt><dd className="h2 num">{d ? <Counter value={d.spent} format={(v) => money(Math.round(v))} /> : <Skeleton style={{ width: 80, height: 28 }} />}</dd></div>
        <div><dt className="meta">Saved</dt><dd className="h2 num">{wish.count}</dd></div>
        <div><dt className="meta">Unread</dt><dd className="h2 num">{d ? d.unread : '—'}</dd></div>
      </dl>

      <section className="acc-card" aria-labelledby="acc-latest">
        <div className="spread"><h2 id="acc-latest" className="h3">Latest order</h2><Link to="/account/orders" className="link-arrow">All orders <ArrowRight size={14} /></Link></div>
        {!d ? <Skeleton style={{ height: 120, marginTop: 16 }} /> : !d.latestOrder ? (
          <EmptyState compact title="No orders yet" action={<Button to="/collections/afterdark">Shop the new drop</Button>}>When you order, you can follow it here from the studio to your door.</EmptyState>
        ) : (
          <Link to={`/account/orders/${d.latestOrder.id}`} className="acc-latest">
            <div className="spread">
              <span><span className="h4">{d.latestOrder.number}</span> <span className="body-sm muted">· {dateShort(d.latestOrder.date)} · {money(d.latestOrder.total)}</span></span>
              <StatusBadge status={d.latestOrder.status} />
            </div>
            <StatusTracker order={d.latestOrder} compact />
            <ul className="acc-thumbs">{d.latestOrder.items.slice(0, 5).map((it, i) => <li key={i}><Img image={it.image} ratio="4 / 5" sizes="56px" /></li>)}</ul>
          </Link>
        )}
      </section>

      <div className="acc-two">
        <section className="acc-card" aria-labelledby="acc-inbox">
          <div className="spread"><h2 id="acc-inbox" className="h3">Inbox</h2><Link to="/account/inbox" className="link-arrow">Open <ArrowRight size={14} /></Link></div>
          {inbox.isLoading ? <Skeleton style={{ height: 100, marginTop: 16 }} /> : (
            <ul className="acc-msgs">
              {(inbox.data?.messages || []).slice(0, 3).map((n) => (
                <li key={n.id} className={cx('acc-msg', !n.read && 'is-unread')}>
                  <span className="acc-msg-title">{n.title}</span>
                  <span className="meta dim">{timeAgo(n.date)}</span>
                </li>
              ))}
              {!inbox.data?.messages?.length && <li className="body-sm muted">No messages yet.</li>}
            </ul>
          )}
        </section>
        <section className="acc-card" aria-labelledby="acc-saved">
          <div className="spread"><h2 id="acc-saved" className="h3">Saved</h2><Link to="/wishlist" className="link-arrow">All saved <ArrowRight size={14} /></Link></div>
          {saved.length ? (
            <ul className="acc-saved">{saved.map((p) => <li key={p.id}><Link to={`/product/${p.slug}`}><Img image={p.images[0]} ratio="4 / 5" sizes="100px" /><span className="body-sm truncate">{p.name}</span></Link></li>)}</ul>
          ) : <p className="body-sm muted" style={{ marginTop: 14 }}>Tap the heart on a piece to keep it here.</p>}
        </section>
      </div>
    </div>
  );
}
