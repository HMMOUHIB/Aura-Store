import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Ban, CheckCircle2, Trash2 } from 'lucide-react';
import { Link, useNavigate } from '../../lib/nav.jsx';
import { useAdmin, useAdminAction } from '../api.js';
import { PageHead, DataTable, Status, Confirm } from '../components.jsx';
import { Badge, Button, ErrorState, Field, Input, Skeleton, Stars, Textarea } from '../../components/ui/index.jsx';
import { Dialog } from '../../components/ui/Overlay.jsx';
import { money, number, dateShort, dateTime, timeAgo, initials } from '../../lib/format.js';

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const q = useAdmin('customer', { id });
  const [msg, setMsg] = useState(false);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [confirm, setConfirm] = useState(null);
  const c = q.data?.customer;
  const message = useAdminAction('customer_message', { success: 'Message sent', onSuccess: () => { setMsg(false); setTitle(''); setText(''); } });
  const status = useAdminAction('customer_status', { success: (r) => (r.status === 'blocked' ? 'Account blocked' : 'Account unblocked'), onSuccess: () => setConfirm(null) });
  const remove = useAdminAction('customer_delete', { success: 'Account deleted', onSuccess: () => navigate('/admin/customers') });

  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} title="This customer couldn’t be loaded" />;
  if (!c) return <div className="cc-page"><Skeleton style={{ height: 420 }} /></div>;
  const aov = c.orders ? c.spent / c.orders : 0;

  return (
    <div className="cc-page">
      <Link to="/admin/customers" className="link-btn body-sm"><ArrowLeft size={14} /> Customers</Link>
      <PageHead kicker={`Customer since ${dateShort(c.joined)}`} title={c.name}
        sub={<>{c.email}{c.city ? ` · ${c.city}, ${c.country}` : ''}</>}>
        <Button variant="ghost" icon={<Mail size={15} />} onClick={() => setMsg(true)}>Message</Button>
        {c.status === 'blocked'
          ? <Button variant="ghost" icon={<CheckCircle2 size={15} />} onClick={() => status.mutate({ id: c.id, status: 'active' })} loading={status.isPending}>Unblock</Button>
          : <Button variant="danger" icon={<Ban size={15} />} onClick={() => setConfirm('block')}>Block</Button>}
      </PageHead>

      <div className="cc-person-head cc-card">
        <span className="avatar avatar--lg" aria-hidden="true">{initials(c.name)}</span>
        <dl className="cc-person-stats">
          <div><dt className="cc-kpi-label">Lifetime spend</dt><dd className="cc-stat-value">{money(Math.round(c.spent))}</dd></div>
          <div><dt className="cc-kpi-label">Orders</dt><dd className="cc-stat-value">{number(c.orders)}</dd></div>
          <div><dt className="cc-kpi-label">Average order</dt><dd className="cc-stat-value">{money(Math.round(aov))}</dd></div>
          <div><dt className="cc-kpi-label">Last order</dt><dd className="cc-stat-value cc-stat-value--sm">{c.lastOrder ? timeAgo(c.lastOrder) : 'Never'}</dd></div>
        </dl>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          <Badge tone={c.segment === 'VIP' ? 'accent' : 'default'}>{c.segment}</Badge>
          <Badge tone={c.status === 'blocked' ? 'danger' : 'ok'} dot>{c.status === 'blocked' ? 'Blocked' : 'Active'}</Badge>
          {c.isDemo && <Badge>Demo customer</Badge>}
        </div>
      </div>

      <div className="cc-grid cc-grid--main">
        <section className="cc-card cc-card--flush">
          <h2 className="chart-title cc-pad">Orders</h2>
          <DataTable
            rows={c.orderList}
            onRow={(o) => navigate(`/admin/orders/${o.id}`)}
            rowHref={(o) => `/admin/orders/${o.id}`}
            columns={[
              { key: 'number', label: 'Order', render: (o) => <b>{o.number}</b> },
              { key: 'date', label: 'Placed', render: (o) => <span className="muted">{dateTime(o.date)}</span> },
              { key: 'pieces', label: 'Pieces', num: true, hideSm: true },
              { key: 'status', label: 'Status', render: (o) => <Status value={o.status} /> },
              { key: 'total', label: 'Total', num: true, render: (o) => money(o.total) },
            ]}
            empty="No orders yet."
          />
        </section>
        <aside className="cc-stack">
          <section className="cc-card">
            <h2 className="chart-title">Favourite pieces</h2>
            {c.favourites.length === 0 ? <p className="body-sm muted">Nothing ordered yet.</p> : (
              <ul className="cc-mini-list">{c.favourites.map((f) => <li key={f.slug} className="cc-mini"><span className="grow">{f.name}</span><span className="meta num">× {f.units}</span></li>)}</ul>
            )}
          </section>
          <section className="cc-card">
            <h2 className="chart-title">Reviews</h2>
            {c.reviews.length === 0 ? <p className="body-sm muted">No reviews written.</p> : (
              <ul className="cc-mini-list">{c.reviews.map((r, i) => <li key={i} className="cc-review"><Stars value={r.rating} size={12} /><b className="body-sm">{r.title}</b><span className="meta dim">{r.product} · {dateShort(r.created_at)}</span></li>)}</ul>
            )}
          </section>
          <section className="cc-card">
            <h2 className="chart-title">Account</h2>
            <p className="body-sm muted">Last signed in {c.lastLogin ? timeAgo(c.lastLogin) : 'never'}.</p>
            <Button variant="quiet" size="sm" icon={<Trash2 size={14} />} disabled={c.orders > 0} onClick={() => setConfirm('delete')}
              title={c.orders > 0 ? 'Customers with orders can be blocked, not deleted.' : undefined}>Delete account</Button>
            {c.orders > 0 && <p className="body-sm dim">Accounts with orders can’t be deleted, so your sales history stays intact. Block it instead.</p>}
          </section>
        </aside>
      </div>

      <Dialog open={msg} onClose={() => setMsg(false)} title={`Message ${c.name.split(' ')[0]}`} description="Lands in their inbox on the site." size="md"
        footer={<><Button variant="ghost" onClick={() => setMsg(false)}>Cancel</Button><Button variant="accent" loading={message.isPending} disabled={!title.trim() || !text.trim()} onClick={() => message.mutate({ id: c.id, title, message: text })}>Send</Button></>}>
        <div className="stack" style={{ '--stack': '14px' }}>
          <Field label="Title" htmlFor="cm-t"><Input id="cm-t" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={180} /></Field>
          <Field label="Message" htmlFor="cm-m"><Textarea id="cm-m" value={text} onChange={(e) => setText(e.target.value)} rows={5} /></Field>
        </div>
      </Dialog>
      <Confirm open={confirm === 'block'} onClose={() => setConfirm(null)} title={`Block ${c.name}?`} confirmLabel="Block account" busy={status.isPending}
        onConfirm={() => status.mutate({ id: c.id, status: 'blocked' })}>They’ll be signed out and can’t sign in until you unblock them. Their orders stay as they are.</Confirm>
      <Confirm open={confirm === 'delete'} onClose={() => setConfirm(null)} title={`Delete ${c.name}’s account?`} confirmLabel="Delete" busy={remove.isPending}
        onConfirm={() => remove.mutate({ id: c.id })}>This can’t be undone.</Confirm>
    </div>
  );
}
