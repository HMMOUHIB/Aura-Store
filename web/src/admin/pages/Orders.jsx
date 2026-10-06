import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, m } from 'motion/react';
import { useNavigate } from '../../lib/nav.jsx';
import { useAdmin, useAdminAction } from '../api.js';
import { PageHead, FilterTabs, SearchBox, DataTable, Pager, Status, Confirm } from '../components.jsx';
import { Button, ErrorState, Select } from '../../components/ui/index.jsx';
import { useDebounced } from '../../hooks/index.js';
import { money, number, dateTime } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';

const STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

export default function Orders() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [term, setTerm] = useState('');
  const [range, setRange] = useState('');
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState([]);
  const [bulk, setBulk] = useState(null);
  const dq = useDebounced(term, 250);
  const q = useAdmin('orders', { status, q: dq, range, page });
  const d = q.data;
  const counts = d?.statusCounts || {};
  const all = Object.values(counts).reduce((a, b) => a + b, 0);
  const apply = useAdminAction('orders_bulk_status', { success: (r, v) => `${r.updated} orders moved to ${v.status}`, onSuccess: () => { setPicked([]); setBulk(null); } });

  const setStatus = (s) => { setPage(1); setPicked([]); setParams(s ? { status: s } : {}, { replace: true }); };
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const rows = d?.orders || [];
  const allPicked = rows.length > 0 && rows.every((o) => picked.includes(o.id));

  if (q.isError && !d) return <ErrorState error={q.error} onRetry={q.refetch} />;
  return (
    <div className="cc-page">
      <PageHead kicker="Fulfilment" title="Orders" sub={d ? `${number(all)} orders · ${number((counts.Pending || 0) + (counts.Processing || 0))} to fulfil` : ' '} />
      <div className="cc-toolbar">
        <FilterTabs label="Order status" value={status} onChange={setStatus}
          tabs={[{ value: '', label: 'All', count: all }, ...STATUSES.map((s) => ({ value: s, label: s, count: counts[s] || 0 }))]} />
        <div className="cc-toolbar-row">
          <SearchBox value={term} onChange={(v) => { setTerm(v); setPage(1); }} placeholder="Order number, customer or city" />
          <Select value={range} onChange={(e) => { setRange(e.target.value); setPage(1); }} aria-label="Placed">
            <option value="">Any date</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option>
          </Select>
        </div>
      </div>

      <AnimatePresence>
        {picked.length > 0 && (
          <m.div className="cc-bulk" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: ease.out }}>
            <span className="body-sm"><b className="num">{picked.length}</b> selected</span>
            {['Processing', 'Shipped', 'Delivered'].map((s) => <Button key={s} size="sm" variant="ghost" onClick={() => setBulk(s)}>Mark {s.toLowerCase()}</Button>)}
            <Button size="sm" variant="quiet" onClick={() => setPicked([])}>Clear</Button>
          </m.div>
        )}
      </AnimatePresence>

      <div className="cc-card cc-card--flush">
        <DataTable
          loading={q.isLoading}
          dim={q.isFetching && !q.isLoading}
          rows={rows}
          onRow={(o) => navigate(`/admin/orders/${o.id}`)}
          columns={[
            { key: 'pick', label: <input type="checkbox" className="cc-check" aria-label="Select all on this page" checked={allPicked} onChange={() => setPicked(allPicked ? [] : rows.map((o) => o.id))} />,
              render: (o) => <input type="checkbox" className="cc-check" aria-label={`Select ${o.number}`} checked={picked.includes(o.id)} onClick={(e) => e.stopPropagation()} onChange={() => toggle(o.id)} />, className: 'cc-col-check' },
            { key: 'number', label: 'Order', render: (o) => <b className="cc-nowrap">{o.number}</b> },
            { key: 'customer', label: 'Customer', render: (o) => <span className="cc-two-line"><span>{o.customer?.name || 'Deleted account'}</span><span className={o.shipTo?.city ? 'meta dim' : 'meta dim cc-email'}>{o.shipTo?.city ? `${o.shipTo.city}, ${o.shipTo.country}` : o.customer?.email}</span></span> },
            { key: 'date', label: 'Placed', render: (o) => <span className="muted">{dateTime(o.date)}</span>, hideSm: true },
            { key: 'pieces', label: 'Pieces', num: true, hideSm: true },
            { key: 'payment', label: 'Payment', render: (o) => <Status value={o.paymentStatus} />, hideSm: true },
            { key: 'status', label: 'Status', render: (o) => <Status value={o.status} /> },
            { key: 'total', label: 'Total', num: true, render: (o) => <b>{money(o.total)}</b> },
          ]}
          empty={status || dq || range ? 'No orders match these filters.' : 'No orders yet. They land here the moment a customer checks out.'}
        />
      </div>
      {d && <Pager page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />}

      <Confirm open={!!bulk} onClose={() => setBulk(null)} title={`Mark ${picked.length} orders as ${bulk?.toLowerCase()}?`} tone="accent" confirmLabel="Update orders"
        busy={apply.isPending} onConfirm={() => apply.mutate({ ids: picked, status: bulk })}>
        Each customer gets a message in their inbox about the change, and the order timeline records it.
      </Confirm>
    </div>
  );
}
