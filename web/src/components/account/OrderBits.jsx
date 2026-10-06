import { Link } from '../../lib/nav.jsx';
import { m } from 'motion/react';
import { Check, X } from 'lucide-react';
import { Img } from '../ui/Img.jsx';
import { Badge } from '../ui/index.jsx';
import { money, dateTime, cx } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';

const STEPS = [
  { status: 'Pending', label: 'Placed' },
  { status: 'Processing', label: 'Packed' },
  { status: 'Shipped', label: 'Shipped' },
  { status: 'Delivered', label: 'Delivered' },
];

export const STATUS_TONE = { Pending: 'warn', Processing: 'info', Shipped: 'accent', Delivered: 'ok', Cancelled: 'danger' };

export function StatusBadge({ status }) {
  return <Badge tone={STATUS_TONE[status] || 'default'} dot>{status}</Badge>;
}

/** The four stages of an order, with the time each was reached (from order_events). */
export function StatusTracker({ order, compact }) {
  const when = Object.fromEntries((order.events || []).map((e) => [e.status, e.date]));
  if (order.status === 'Cancelled') {
    return (
      <div className="tracker tracker--cancelled">
        <span className="tracker-x"><X size={14} /></span>
        <p className="body-sm">Cancelled {when.Cancelled ? `on ${dateTime(when.Cancelled)}` : ''}. Nothing will be charged.</p>
      </div>
    );
  }
  const at = STEPS.findIndex((s) => s.status === order.status);
  return (
    <ol className={cx('tracker', compact && 'tracker--compact')}>
      {STEPS.map((s, i) => {
        const done = i <= at;
        return (
          <li key={s.status} className={cx('tracker-step', done && 'is-done', i === at && 'is-now')}>
            <span className="tracker-dot">{done && <Check size={11} strokeWidth={3} />}</span>
            {i < STEPS.length - 1 && (
              <span className="tracker-line"><m.span initial={{ scaleX: 0 }} animate={{ scaleX: i < at ? 1 : 0 }} transition={{ duration: 0.7, ease: ease.out, delay: 0.2 + i * 0.15 }} /></span>
            )}
            <span className="tracker-label">{s.label}</span>
            {!compact && <span className="meta tracker-when">{when[s.status] ? dateTime(when[s.status]) : '—'}</span>}
          </li>
        );
      })}
    </ol>
  );
}

export function OrderLines({ order }) {
  return (
    <ul className="order-lines">
      {order.items.map((it, i) => (
        <li key={i} className="order-line">
          {it.slug ? (
            <Link to={`/product/${it.slug}`} className="order-line-img"><Img image={it.image} ratio="4 / 5" sizes="72px" /></Link>
          ) : <span className="order-line-img"><Img image={it.image} ratio="4 / 5" sizes="72px" /></span>}
          <span className="grow">
            <span className="order-line-name">{it.slug ? <Link to={`/product/${it.slug}`}>{it.name}</Link> : it.name}</span>
            <span className="meta">{[it.color, it.size, `Qty ${it.qty}`].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="price num">{money(it.price * it.qty)}</span>
        </li>
      ))}
    </ul>
  );
}

export function OrderTotals({ order }) {
  return (
    <dl className="co-totals">
      <div><dt>Subtotal</dt><dd className="num">{money(order.subtotal)}</dd></div>
      {order.discount > 0 && <div className="co-discount"><dt>Code {order.promoCode}</dt><dd className="num">−{money(order.discount)}</dd></div>}
      <div><dt>Shipping</dt><dd className="num">{order.shipping ? money(order.shipping) : 'Free'}</dd></div>
      <div className="co-total"><dt>Total</dt><dd className="num">{money(order.total)}</dd></div>
      <div><dt>Payment</dt><dd>{order.paymentMethod} · {order.paymentStatus}</dd></div>
    </dl>
  );
}

export function Address({ to }) {
  if (!to?.line1) return <p className="muted body-sm">No address on this order.</p>;
  return (
    <address className="address body-sm">
      {to.name}<br />{to.line1}<br />{to.postal} {to.city}<br />{to.country}{to.phone ? <><br />{to.phone}</> : null}
    </address>
  );
}
