import { Link } from '../../lib/nav.jsx';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { get } from '../../lib/api.js';
import { useTitle } from '../../hooks/index.js';
import { StatusBadge } from '../../components/account/OrderBits.jsx';
import { Button, EmptyState, ErrorState, Skeleton } from '../../components/ui/index.jsx';
import { Img } from '../../components/ui/Img.jsx';
import { money, dateShort, plural } from '../../lib/format.js';

export default function Orders() {
  useTitle('Your orders');
  const q = useQuery({ queryKey: ['account', 'orders'], queryFn: () => get('account.php?action=orders') });
  return (
    <div>
      <header className="acc-head"><p className="meta">{q.data ? plural(q.data.orders.length, 'order') : ' '}</p><h1 className="h1">Orders</h1></header>
      {q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : q.isLoading ? (
        <div className="stack">{[0, 1, 2].map((i) => <Skeleton key={i} style={{ height: 96 }} />)}</div>
      ) : !q.data.orders.length ? (
        <EmptyState title="No orders yet" action={<Button to="/shop">Start shopping</Button>}>Everything you order shows up here, with each step from the studio to your door.</EmptyState>
      ) : (
        <ul className="acc-orders">
          {q.data.orders.map((o) => (
            <li key={o.id}>
              <Link to={`/account/orders/${o.id}`} className="acc-order">
                <ul className="acc-thumbs">{o.items.slice(0, 3).map((it, i) => <li key={i}><Img image={it.image} ratio="4 / 5" sizes="56px" /></li>)}</ul>
                <span className="grow">
                  <span className="h4">{o.number}</span>
                  <span className="body-sm muted">{dateShort(o.date)} · {plural(o.items.reduce((s, i) => s + i.qty, 0), 'piece')}</span>
                </span>
                <StatusBadge status={o.status} />
                <span className="price num">{money(o.total)}</span>
                <ChevronRight size={16} className="dim" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
