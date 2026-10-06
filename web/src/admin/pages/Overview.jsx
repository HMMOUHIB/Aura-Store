import { useState } from 'react';
import { ArrowRight, AlertTriangle, PackageCheck } from 'lucide-react';
import { Link } from '../../lib/nav.jsx';
import { useSession } from '../../state/session.jsx';
import { useAdmin } from '../api.js';
import { PageHead, RangePicker, Kpi, Status, DataTable, StockBadge, RANGE_TEXT } from '../components.jsx';
import { ChartFrame, TimeChart, BarList, COMPARE, SERIES, dateLabel } from '../charts.jsx';
import { ErrorState, Skeleton } from '../../components/ui/index.jsx';
import { Img } from '../../components/ui/Img.jsx';
import { money, moneyCompact, number, percent, dateTime, timeAgo, titleCase } from '../../lib/format.js';

export default function Overview() {
  const { user } = useSession();
  const [range, setRange] = useState('30d');
  const q = useAdmin('overview', { range });
  const d = q.data;
  const hour = new Date().getHours();
  const hello = hour < 5 ? 'Working late' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  if (q.isError && !d) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const s = d?.series || [];
  const pick = (k) => s.map((x) => x[k] ?? 0);
  const gran = d?.range?.granularity || 'day';

  return (
    <div className="cc-page">
      <PageHead kicker={today} title={`${hello}, ${user?.name?.split(' ')[0] || 'team'}.`} sub={`Here’s the store over the ${RANGE_TEXT[range]}.`}>
        <RangePicker value={range} onChange={setRange} />
      </PageHead>

      <div className="cc-kpis">
        {!d ? Array.from({ length: 5 }, (_, i) => <div key={i} className="cc-card cc-kpi"><Skeleton style={{ height: 70 }} /></div>) : (
          <>
            <Kpi index={0} label="Revenue" value={d.kpis.revenue} format={(v) => money(Math.round(v))} delta={d.deltas.revenue} spark={pick('revenue')} />
            <Kpi index={1} label="Orders" value={d.kpis.orders} format={(v) => number(Math.round(v))} delta={d.deltas.orders} spark={pick('orders')} />
            <Kpi index={2} label="Average order" value={d.kpis.aov} format={(v) => money(Math.round(v * 100) / 100)} delta={d.deltas.aov} spark={pick('aov')} />
            <Kpi index={3} label="Conversion" value={d.kpis.conversion || 0} format={(v) => `${v.toFixed(2)}%`} delta={d.deltas.conversion} spark={pick('conversion')} />
            <Kpi index={4} label="New customers" value={d.kpis.newCustomers} format={(v) => number(Math.round(v))} delta={d.deltas.newCustomers} spark={pick('newCustomers')} />
          </>
        )}
      </div>

      <div className="cc-grid cc-grid--main">
        <ChartFrame
          title="Revenue"
          subtitle={d ? `${money(d.kpis.revenue)} from ${number(d.kpis.orders)} orders · cancelled orders excluded` : ' '}
          legend={[{ label: 'This period', color: SERIES[0] }, { label: 'Previous period', color: COMPARE }]}
          table={d && { columns: [{ key: 'date', label: 'Period', format: (v) => dateLabel(v, gran, true) }, { key: 'orders', label: 'Orders', num: true }, { key: 'revenue', label: 'Revenue', num: true, format: (v) => money(v) }], rows: s }}
        >
          {d ? <TimeChart data={s} compare={d.previousSeries} gran={gran} format={(v, axis) => (axis ? moneyCompact(v) : money(v))} height={280} /> : <Skeleton style={{ height: 280 }} />}
        </ChartFrame>

        <section className="cc-card cc-attn" aria-labelledby="attn">
          <h2 id="attn" className="chart-title">Needs attention</h2>
          {!d ? <Skeleton style={{ height: 240 }} /> : (
            <>
              <Link to="/admin/orders?status=Pending" className="cc-attn-row">
                <PackageCheck size={18} />
                <span className="grow"><b className="num">{d.statusCounts.Pending}</b> orders waiting to be packed<span className="body-sm muted"> · {d.statusCounts.Processing} being packed</span></span>
                <ArrowRight size={15} />
              </Link>
              <p className="meta cc-attn-h">Low on stock</p>
              {d.lowStock.length === 0 ? <p className="body-sm muted">Every active piece has more than the low-stock line.</p> : (
                <ul className="cc-mini-list">
                  {d.lowStock.slice(0, 6).map((p) => (
                    <li key={p.id}>
                      <Link to={`/admin/inventory?focus=${p.id}`} className="cc-mini">
                        <Img image={p.image} ratio="1 / 1" sizes="40px" className="cc-mini-img" />
                        <span className="grow truncate">{p.name}</span>
                        <StockBadge status={p.stock === 0 ? 'out' : 'low'} stock={p.stock} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {d.lowStock.some((p) => p.stock === 0) && <p className="cc-attn-note body-sm"><AlertTriangle size={14} /> Sold-out pieces stay visible in the store with a “sold out” label.</p>}
            </>
          )}
        </section>
      </div>

      <div className="cc-grid cc-grid--two">
        <section className="cc-card" aria-labelledby="recent">
          <div className="chart-head"><h2 id="recent" className="chart-title">Latest orders</h2><Link to="/admin/orders" className="link-arrow">All orders <ArrowRight size={14} /></Link></div>
          <DataTable
            loading={!d}
            rows={d?.recentOrders}
            rowHref={(o) => `/admin/orders/${o.id}`}
            columns={[
              { key: 'number', label: 'Order', render: (o) => <b className="cc-nowrap">{o.number}</b> },
              { key: 'customer', label: 'Customer', render: (o) => o.customer?.name || 'Deleted account' },
              { key: 'date', label: 'Placed', render: (o) => <span className="muted">{timeAgo(o.date)}</span>, hideSm: true },
              { key: 'status', label: 'Status', render: (o) => <Status value={o.status} /> },
              { key: 'total', label: 'Total', num: true, render: (o) => money(o.total) },
            ]}
            empty="No orders yet. They appear here as soon as they’re placed."
          />
        </section>
        <ChartFrame title="Top products" subtitle="By revenue in this period"
          table={d && { columns: [{ key: 'name', label: 'Product' }, { key: 'units', label: 'Units', num: true }, { key: 'revenue', label: 'Revenue', num: true, format: (v) => money(v) }], rows: d.topProducts }}>
          {!d ? <Skeleton style={{ height: 220 }} /> : (
            <BarList rows={d.topProducts.map((p) => ({ key: p.id, label: <Link to={`/admin/products/${p.id}`} className="cc-bar-link">{p.name}</Link>, value: p.revenue, units: p.units }))}
              format={(v) => money(Math.round(v))} sub={(r) => ` · ${r.units} sold`} />
          )}
        </ChartFrame>
      </div>

      <div className="cc-grid cc-grid--two">
        <ChartFrame title="Revenue by category" subtitle="Share of item revenue"
          table={d && { columns: [{ key: 'key', label: 'Category', format: titleCase }, { key: 'units', label: 'Units', num: true }, { key: 'revenue', label: 'Revenue', num: true, format: (v) => money(v) }, { key: 'share', label: 'Share', num: true, format: (v) => percent(v) }], rows: d.categories }}>
          {!d ? <Skeleton style={{ height: 200 }} /> : <BarList rows={d.categories.map((c) => ({ key: c.key, label: titleCase(c.key), value: c.revenue, share: c.share }))} format={(v) => moneyCompact(v)} sub={(r) => ` · ${percent(r.share, 0)}`} />}
        </ChartFrame>
        <section className="cc-card" aria-labelledby="act">
          <h2 id="act" className="chart-title">Activity</h2>
          {!d ? <Skeleton style={{ height: 200 }} /> : d.activity.length === 0 ? <p className="body-sm muted">Changes made in the Command Center are logged here.</p> : (
            <ul className="cc-activity">
              {d.activity.map((a, i) => (
                <li key={i}><span className="cc-activity-dot" /><span className="grow"><b>{a.action}</b> <span className="muted">{a.details}</span></span><span className="meta dim" title={dateTime(a.created_at)}>{timeAgo(a.created_at)}</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
