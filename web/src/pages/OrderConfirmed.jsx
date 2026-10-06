import { useLocation, useParams, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { m } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { get } from '../lib/api.js';
import { useSession } from '../state/session.jsx';
import { useTitle } from '../hooks/index.js';
import { StatusTracker, OrderLines, OrderTotals, Address } from '../components/account/OrderBits.jsx';
import { Button, ErrorState, Mark, Skeleton } from '../components/ui/index.jsx';
import { LineReveal } from '../motion/index.jsx';
import { ease } from '../motion/tokens.js';

export default function OrderConfirmed() {
  const { id } = useParams();
  const { state } = useLocation();
  const { user, ready } = useSession();
  useTitle('Order confirmed');
  const q = useQuery({
    queryKey: ['account', 'order', id],
    queryFn: () => get(`account.php?action=order&id=${id}`),
    initialData: state?.order ? { order: state.order } : undefined,
    enabled: !!user,
  });
  if (ready && !user) return <Navigate to={`/signin?next=/order/${id}`} replace />;
  const o = q.data?.order;

  return (
    <div className="wrap confirm">
      {q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : !o ? <Skeleton style={{ height: 320 }} /> : (
        <>
          <header className="confirm-head">
            <m.span className="confirm-mark" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8, ease: ease.out }}><Mark size={56} /></m.span>
            <p className="meta">Order {o.number}</p>
            <LineReveal as="h1" lines={[state?.fresh ? 'Thank you.' : 'Your order.']} className="display" inView={false} />
            <p className="lead">{state?.fresh ? `It’s in, ${user?.name?.split(' ')[0] || ''}. We’ve sent a confirmation to your inbox on the site, and we’ll message you again as it moves.` : 'Here’s where it stands.'}</p>
          </header>
          <section className="confirm-track" aria-label="Order progress"><StatusTracker order={o} /></section>
          <div className="confirm-grid">
            <section aria-labelledby="cf-items"><h2 id="cf-items" className="h3">Pieces</h2><OrderLines order={o} /><OrderTotals order={o} /></section>
            <aside className="confirm-side">
              <div><h2 className="h4">Delivering to</h2><Address to={o.shipTo} /></div>
              <div>
                <h2 className="h4">What happens next</h2>
                <ol className="confirm-next body-sm muted">
                  <li>We pack your order at the studio within one to two working days.</li>
                  <li>You get a message when it ships, with the courier’s delivery window.</li>
                  <li>Pay the courier by cash or card when it arrives.</li>
                </ol>
              </div>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <Button to={`/account/orders/${o.id}`} variant="ghost">Follow this order</Button>
                <Button to="/shop" iconRight={<ArrowRight size={15} />}>Keep shopping</Button>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
