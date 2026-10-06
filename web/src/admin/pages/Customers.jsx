import { useState } from 'react';
import { useNavigate } from '../../lib/nav.jsx';
import { useAdmin } from '../api.js';
import { PageHead, FilterTabs, SearchBox, DataTable, Pager } from '../components.jsx';
import { Badge, ErrorState, Select, Skeleton } from '../../components/ui/index.jsx';
import { useDebounced } from '../../hooks/index.js';
import { money, number, dateShort, timeAgo, initials, percent } from '../../lib/format.js';

const SEG_TONE = { VIP: 'accent', Repeat: 'info', 'First order': 'default', 'No orders yet': 'outline' };

export default function Customers() {
  const navigate = useNavigate();
  const [segment, setSegment] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('spent');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(term, 250);
  const q = useAdmin('customers', { segment, status, sort, q: dq, page });
  const d = q.data;
  const s = d?.summary;
  if (q.isError && !d) return <ErrorState error={q.error} onRetry={q.refetch} />;

  return (
    <div className="cc-page">
      <PageHead kicker="People" title="Customers" sub={s ? `${number(s.total)} accounts · ${number(s.buyers)} have ordered` : ' '} />
      <div className="cc-stats">
        {!s ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} style={{ height: 70 }} />) : (
          <>
            <div className="cc-stat"><p className="cc-kpi-label">Customers</p><p className="cc-stat-value">{number(s.total)}</p><p className="body-sm muted">{number(s.new30)} joined in the last 30 days</p></div>
            <div className="cc-stat"><p className="cc-kpi-label">Have ordered</p><p className="cc-stat-value">{number(s.buyers)}</p><p className="body-sm muted">{percent((s.buyers / Math.max(1, s.total)) * 100, 0)} of accounts</p></div>
            <div className="cc-stat"><p className="cc-kpi-label">Repeat rate</p><p className="cc-stat-value">{percent(s.repeatRate)}</p><p className="body-sm muted">ordered twice or more</p></div>
            <div className="cc-stat"><p className="cc-kpi-label">Orders per buyer</p><p className="cc-stat-value">{s.avgOrders.toFixed(2)}</p><p className="body-sm muted">{number(s.blocked)} blocked accounts</p></div>
          </>
        )}
      </div>

      <div className="cc-toolbar">
        <FilterTabs label="Segment" value={segment} onChange={(v) => { setSegment(v); setPage(1); }} tabs={[
          { value: '', label: 'Everyone' }, { value: 'vip', label: 'VIP · €500+' }, { value: 'repeat', label: 'Repeat' }, { value: 'new', label: 'New · 30 days' }, { value: 'none', label: 'No orders' },
        ]} />
        <div className="cc-toolbar-row">
          <SearchBox value={term} onChange={(v) => { setTerm(v); setPage(1); }} placeholder="Name, email or city" />
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Account status">
            <option value="">Any status</option><option value="active">Active</option><option value="blocked">Blocked</option>
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="spent">Most spent</option><option value="orders">Most orders</option><option value="recent">Ordered recently</option><option value="">Newest accounts</option><option value="name">Name</option>
          </Select>
        </div>
      </div>

      <div className="cc-card cc-card--flush">
        <DataTable
          loading={q.isLoading}
          dim={q.isFetching && !q.isLoading}
          rows={d?.customers}
          onRow={(c) => navigate(`/admin/customers/${c.id}`)}
          rowHref={(c) => `/admin/customers/${c.id}`}
          columns={[
            { key: 'name', label: 'Customer', render: (c) => (
              <span className="cc-person"><span className="avatar avatar--sm" aria-hidden="true">{initials(c.name)}</span>
                <span className="cc-two-line"><b>{c.name}</b><span className="meta dim cc-email">{c.email}</span></span></span>
            ) },
            { key: 'city', label: 'Location', render: (c) => <span className="muted">{[c.city, c.country].filter(Boolean).join(', ') || '—'}</span>, hideSm: true },
            { key: 'orders', label: 'Orders', num: true },
            { key: 'spent', label: 'Spent', num: true, render: (c) => money(Math.round(c.spent)) },
            { key: 'lastOrder', label: 'Last order', render: (c) => <span className="muted">{c.lastOrder ? timeAgo(c.lastOrder) : '—'}</span>, hideSm: true },
            { key: 'joined', label: 'Customer since', render: (c) => <span className="muted">{dateShort(c.joined)}</span>, hideSm: true },
            { key: 'segment', label: 'Segment', render: (c) => <span className="row" style={{ gap: 6 }}><Badge tone={SEG_TONE[c.segment]}>{c.segment}</Badge>{c.status === 'blocked' && <Badge tone="danger">Blocked</Badge>}</span> },
          ]}
          empty="No customers match these filters."
        />
      </div>
      {d && <Pager page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />}
    </div>
  );
}
