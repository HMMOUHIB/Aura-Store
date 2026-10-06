import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, Check, Truck, PackageOpen, XCircle } from 'lucide-react';
import { Link } from '../../lib/nav.jsx';
import { useAdmin, useAdminAction } from '../api.js';
import { PageHead, Status, Confirm } from '../components.jsx';
import { OrderLines, OrderTotals, Address, StatusTracker } from '../../components/account/OrderBits.jsx';
import { Badge, Button, ErrorState, Select, Skeleton } from '../../components/ui/index.jsx';
import { money, number, dateTime } from '../../lib/format.js';

const NEXT = {
  Pending: { status: 'Processing', label: 'Start packing', icon: PackageOpen },
  Processing: { status: 'Shipped', label: 'Mark as shipped', icon: Truck },
  Shipped: { status: 'Delivered', label: 'Mark as delivered', icon: Check },
};

export default function OrderDetail() {
  const { id } = useParams();
  const q = useAdmin('order', { id });
  const [cancel, setCancel] = useState(false);
  const change = useAdminAction('order_status', { success: (r) => `Order is now ${r.order.status.toLowerCase()}`, onSuccess: () => setCancel(false) });
  const o = q.data?.order;
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} title="This order couldn’t be loaded" />;
  if (!o) return <div className="cc-page"><Skeleton style={{ height: 420 }} /></div>;
  const next = NEXT[o.status];
  const stats = o.customerStats;

  return (
    <div className="cc-page">
      <Link to="/admin/orders" className="link-btn body-sm"><ArrowLeft size={14} /> Orders</Link>
      <PageHead kicker={`Placed ${dateTime(o.date)}`} title={o.number}>
        <span className="row"><Status value={o.status} /><Status value={o.paymentStatus} />{o.isDemo && <Badge>Demo</Badge>}</span>
      </PageHead>

      <section className="cc-card cc-order-flow">
        <StatusTracker order={o} />
        <div className="cc-order-actions">
          {next && <Button variant="accent" icon={<next.icon size={15} />} loading={change.isPending && !cancel} onClick={() => change.mutate({ id: o.id, status: next.status })}>{next.label}</Button>}
          <Select value={o.status} onChange={(e) => change.mutate({ id: o.id, status: e.target.value })} aria-label="Set status" disabled={change.isPending}>
            {['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
          </Select>
          {o.status !== 'Cancelled' && o.status !== 'Delivered' && <Button variant="danger" icon={<XCircle size={15} />} onClick={() => setCancel(true)}>Cancel order</Button>}
        </div>
        <p className="body-sm dim">Every change sends the customer a message in their inbox. Cancelling puts the pieces back in stock.</p>
      </section>

      <div className="cc-grid cc-grid--main">
        <section className="cc-card">
          <h2 className="chart-title">Pieces</h2>
          <OrderLines order={o} />
          <OrderTotals order={o} />
        </section>
        <aside className="cc-stack">
          <section className="cc-card">
            <h2 className="chart-title">Customer</h2>
            {o.customer?.id ? (
              <Link to={`/admin/customers/${o.customer.id}`} className="cc-cust-link">
                <b>{o.customer.name}</b><span className="body-sm muted">{o.customer.email}</span>
                {stats && <span className="body-sm">{number(stats.orders)} orders · {money(+stats.spent)} lifetime</span>}
              </Link>
            ) : <p className="body-sm muted">This customer deleted their account.</p>}
          </section>
          <section className="cc-card"><h2 className="chart-title">Ship to</h2><Address to={o.shipTo} /></section>
          <section className="cc-card">
            <h2 className="chart-title">Timeline</h2>
            <ol className="cc-timeline">
              {o.events.slice().reverse().map((e, i) => (
                <li key={i}><span className="cc-timeline-dot" /><span className="grow"><b>{e.status}</b>{e.note && <span className="muted"> · {e.note}</span>}</span><span className="meta dim">{dateTime(e.date)}</span></li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      <Confirm open={cancel} onClose={() => setCancel(false)} title={`Cancel ${o.number}?`} confirmLabel="Cancel order" busy={change.isPending}
        onConfirm={() => change.mutate({ id: o.id, status: 'Cancelled' })}>
        The {number(o.items.reduce((s, i) => s + i.qty, 0))} pieces go back into stock, the payment is voided and the customer is told in their inbox.
      </Confirm>
    </div>
  );
}
