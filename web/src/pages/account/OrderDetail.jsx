import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link } from '../../lib/nav.jsx';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Star } from 'lucide-react';
import { get } from '../../lib/api.js';
import { useTitle } from '../../hooks/index.js';
import { useCatalog } from '../../state/catalog.js';
import { useSession } from '../../state/session.jsx';
import { StatusTracker, StatusBadge, OrderLines, OrderTotals, Address } from '../../components/account/OrderBits.jsx';
import { ErrorState, Skeleton, Button } from '../../components/ui/index.jsx';
import { Dialog } from '../../components/ui/Overlay.jsx';
import Reviews from '../../components/product/Reviews.jsx';
import { dateTime } from '../../lib/format.js';

export default function OrderDetail() {
  const { id } = useParams();
  const { settings } = useSession();
  const { byId } = useCatalog();
  const [reviewing, setReviewing] = useState(null);
  const q = useQuery({ queryKey: ['account', 'order', id], queryFn: () => get(`account.php?action=order&id=${id}`) });
  const o = q.data?.order;
  useTitle(o ? `Order ${o.number}` : 'Order');
  const reviewProduct = reviewing ? byId.get(reviewing) : null;
  const detail = useQuery({
    queryKey: ['product', reviewProduct?.slug],
    queryFn: () => get(`catalog.php?action=product&slug=${reviewProduct.slug}`),
    enabled: !!reviewProduct,
  });

  return (
    <div>
      <Link to="/account/orders" className="link-btn body-sm"><ArrowLeft size={14} /> All orders</Link>
      {q.isError ? <ErrorState error={q.error} onRetry={q.refetch} title="We couldn’t open this order" /> : !o ? <Skeleton style={{ height: 360, marginTop: 20 }} /> : (
        <>
          <header className="acc-head spread" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div><p className="meta">Placed {dateTime(o.date)}</p><h1 className="h1">{o.number}</h1></div>
            <StatusBadge status={o.status} />
          </header>
          <section className="acc-card"><StatusTracker order={o} /></section>
          <div className="confirm-grid">
            <section className="acc-card" aria-labelledby="od-items">
              <h2 id="od-items" className="h3">Pieces</h2>
              <OrderLines order={o} />
              {o.status === 'Delivered' && (
                <div className="od-review">
                  <p className="body-sm muted">How are they wearing? Reviews help the next person choose a size.</p>
                  <div className="row" style={{ flexWrap: 'wrap' }}>
                    {o.items.filter((it) => it.productId && byId.get(it.productId)).map((it) => (
                      <Button key={it.productId} variant="ghost" size="sm" icon={<Star size={13} />} onClick={() => setReviewing(it.productId)}>Review {it.name}</Button>
                    ))}
                  </div>
                </div>
              )}
              <OrderTotals order={o} />
            </section>
            <aside className="confirm-side">
              <div className="acc-card"><h2 className="h4">Delivering to</h2><Address to={o.shipTo} /></div>
              <div className="acc-card">
                <h2 className="h4">Need a hand?</h2>
                <p className="body-sm muted">Returns are free within 30 days of delivery. Write to <a className="link-btn" href={`mailto:${settings.storeEmail}?subject=${encodeURIComponent(`Order ${o.number}`)}`}>{settings.storeEmail}</a> with your order number.</p>
              </div>
            </aside>
          </div>
        </>
      )}
      <Dialog open={!!reviewProduct} onClose={() => setReviewing(null)} title={reviewProduct ? reviewProduct.name : ''} size="lg">
        {reviewProduct && (detail.data?.canReview === false
          ? <p className="muted">You’ve already reviewed this piece. Thank you.</p>
          : <Reviews product={reviewProduct} detail={detail.data} loading={detail.isLoading} />)}
      </Dialog>
    </div>
  );
}
