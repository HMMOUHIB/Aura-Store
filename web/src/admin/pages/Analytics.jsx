import { useState } from 'react';
import { Link } from '../../lib/nav.jsx';
import { useAdmin } from '../api.js';
import { PageHead, RangePicker, Kpi, DataTable, RANGE_TEXT } from '../components.jsx';
import { ChartFrame, TimeChart, ColumnChart, BarList, Funnel, SERIES, dateLabel } from '../charts.jsx';
import { ErrorState, Segmented, Skeleton } from '../../components/ui/index.jsx';
import { money, moneyCompact, number, percent, titleCase } from '../../lib/format.js';

export default function Analytics() {
  const [range, setRange] = useState('90d');
  const [gran, setGran] = useState('auto');
  const q = useAdmin('analytics', { range, granularity: gran === 'auto' ? '' : gran });
  const d = q.data;
  if (q.isError && !d) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const s = d?.series || [];
  const g = d?.range?.granularity || 'day';
  const k = d?.kpis;
  const totalUnits = d?.sizes?.reduce((a, b) => a + b.units, 0) || 0;

  return (
    <div className="cc-page">
      <PageHead kicker="Analytics" title="How the store is doing" sub={`All figures for the ${RANGE_TEXT[range]}, compared with the period just before. Cancelled orders are excluded.`}>
        <Segmented size="sm" label="Group by" value={gran} onChange={setGran} options={[{ value: 'auto', label: 'Auto' }, { value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
        <RangePicker value={range} onChange={setRange} />
      </PageHead>

      <div className="cc-kpis cc-kpis--4">
        {!k ? Array.from({ length: 8 }, (_, i) => <div key={i} className="cc-card cc-kpi"><Skeleton style={{ height: 60 }} /></div>) : (
          <>
            <Kpi index={0} label="Revenue" value={k.revenue} format={(v) => money(Math.round(v))} delta={d.deltas.revenue} />
            <Kpi index={1} label="Orders" value={k.orders} format={(v) => number(Math.round(v))} delta={d.deltas.orders} />
            <Kpi index={2} label="Average order value" value={k.aov} format={(v) => money(Math.round(v * 100) / 100)} delta={d.deltas.aov} />
            <Kpi index={3} label="Units sold" value={k.units} format={(v) => number(Math.round(v))} delta={d.deltas.units} />
            <Kpi index={4} label="Visitors" value={k.visitors} format={(v) => number(Math.round(v))} delta={d.deltas.visitors} />
            <Kpi index={5} label="Conversion rate" value={k.conversion || 0} format={(v) => `${v.toFixed(2)}%`} delta={d.deltas.conversion} />
            <Kpi index={6} label="New customers" value={k.newCustomers} format={(v) => number(Math.round(v))} delta={d.deltas.newCustomers} />
            <Kpi index={7} label="Discounts given" value={k.discounts} format={(v) => money(Math.round(v))} delta={d.deltas.discounts} goodWhenUp={false} />
          </>
        )}
      </div>

      <div className="cc-grid cc-grid--two">
        <ChartFrame title="Revenue" subtitle={k ? `${money(k.revenue)} in total` : ' '}
          table={d && { columns: [{ key: 'date', label: 'Period', format: (v) => dateLabel(v, g, true) }, { key: 'revenue', label: 'Revenue', num: true, format: (v) => money(v) }], rows: s }}>
          {d ? <TimeChart data={s} gran={g} format={(v, axis) => (axis ? moneyCompact(v) : money(v))} height={240} /> : <Skeleton style={{ height: 240 }} />}
        </ChartFrame>
        <ChartFrame title="Orders" subtitle={k ? `${number(k.orders)} orders · ${number(k.units)} pieces` : ' '}
          table={d && { columns: [{ key: 'date', label: 'Period', format: (v) => dateLabel(v, g, true) }, { key: 'orders', label: 'Orders', num: true }], rows: s }}>
          {d ? <TimeChart data={s} keyName="orders" label="Orders" gran={g} color={SERIES[1]} format={(v) => number(v)} height={240} /> : <Skeleton style={{ height: 240 }} />}
        </ChartFrame>
      </div>

      <div className="cc-grid cc-grid--two">
        <ChartFrame title="Customers" subtitle={k ? `${number(k.newCustomers)} first orders · ${number(k.returningCustomers)} returning` : ' '}
          legend={[{ label: 'New', color: SERIES[0] }, { label: 'Returning', color: SERIES[1] }]}
          table={d && { columns: [{ key: 'date', label: 'Period', format: (v) => dateLabel(v, g, true) }, { key: 'newCustomers', label: 'New', num: true }, { key: 'returningCustomers', label: 'Returning', num: true }], rows: s }}>
          {d ? <ColumnChart data={s} gran={g} series={[{ key: 'newCustomers', label: 'New', color: SERIES[0] }, { key: 'returningCustomers', label: 'Returning', color: SERIES[1] }]} height={240} /> : <Skeleton style={{ height: 240 }} />}
        </ChartFrame>
        <ChartFrame title="Conversion funnel" subtitle="Sessions that reached each step"
          table={d && { columns: [{ key: 'stage', label: 'Step' }, { key: 'value', label: 'Sessions', num: true, format: (v) => number(v) }], rows: d.funnel }}>
          {d ? <Funnel stages={d.funnel} /> : <Skeleton style={{ height: 240 }} />}
        </ChartFrame>
      </div>

      <section className="cc-card" aria-labelledby="tp">
        <div className="chart-head"><h2 id="tp" className="chart-title">Top products</h2><Link to="/admin/products" className="link-arrow">All products</Link></div>
        <DataTable
          loading={!d}
          rows={d?.topProducts}
          rowHref={(p) => `/admin/products/${p.id}`}
          columns={[
            { key: 'name', label: 'Product', render: (p) => <span className="cc-prod-cell"><span className="cc-rank num">{d.topProducts.indexOf(p) + 1}</span>{p.name}</span> },
            { key: 'collection', label: 'Collection', render: (p) => titleCase(p.collection || '—'), hideSm: true },
            { key: 'units', label: 'Units', num: true },
            { key: 'revenue', label: 'Revenue', num: true, render: (p) => money(p.revenue) },
            { key: 'share', label: 'Share', render: (p) => <span className="cc-share"><span style={{ transform: `scaleX(${p.revenue / (d.topProducts[0]?.revenue || 1)})` }} /></span>, hideSm: true },
          ]}
          empty="No sales in this period."
        />
      </section>

      <div className="cc-grid cc-grid--three">
        <ChartFrame title="By collection" table={d && { columns: [{ key: 'name', label: 'Collection' }, { key: 'units', label: 'Units', num: true }, { key: 'revenue', label: 'Revenue', num: true, format: (v) => money(v) }], rows: d.collections }}>
          {d ? <BarList rows={d.collections.map((c) => ({ key: c.key, label: c.name, marker: c.accent, value: c.revenue, share: c.share }))} format={moneyCompact} sub={(r) => ` · ${percent(r.share, 0)}`} /> : <Skeleton style={{ height: 180 }} />}
        </ChartFrame>
        <ChartFrame title="By category" table={d && { columns: [{ key: 'key', label: 'Category', format: titleCase }, { key: 'units', label: 'Units', num: true }, { key: 'revenue', label: 'Revenue', num: true, format: (v) => money(v) }], rows: d.categories }}>
          {d ? <BarList rows={d.categories.map((c) => ({ key: c.key, label: titleCase(c.key), value: c.revenue, share: c.share }))} format={moneyCompact} sub={(r) => ` · ${percent(r.share, 0)}`} /> : <Skeleton style={{ height: 180 }} />}
        </ChartFrame>
        <ChartFrame title="By country" table={d && { columns: [{ key: 'country', label: 'Country' }, { key: 'orders', label: 'Orders', num: true }, { key: 'revenue', label: 'Revenue', num: true, format: (v) => money(v) }], rows: d.geography }}>
          {d ? <BarList rows={d.geography.map((c) => ({ key: c.country, label: c.country, value: c.revenue, orders: c.orders }))} format={moneyCompact} sub={(r) => ` · ${number(r.orders)}`} /> : <Skeleton style={{ height: 180 }} />}
        </ChartFrame>
      </div>

      <div className="cc-grid cc-grid--two">
        <ChartFrame title="Sizes sold" subtitle={totalUnits ? `${number(totalUnits)} apparel pieces` : ' '}
          table={d && { columns: [{ key: 'size', label: 'Size' }, { key: 'units', label: 'Units', num: true }], rows: d.sizes }}>
          {d ? <ColumnChart data={d.sizes.map((x) => ({ label: x.size, units: x.units }))} series={[{ key: 'units', label: 'Units', color: SERIES[0] }]} height={200} format={(v) => number(v)} /> : <Skeleton style={{ height: 200 }} />}
        </ChartFrame>
        <section className="cc-card" aria-labelledby="promo">
          <div className="chart-head"><h2 id="promo" className="chart-title">Promotion codes</h2><Link to="/admin/promotions" className="link-arrow">Manage codes</Link></div>
          <DataTable
            loading={!d}
            rows={d?.promotions}
            rowKey="code"
            columns={[
              { key: 'code', label: 'Code', render: (p) => <code className="cc-code">{p.code}</code> },
              { key: 'orders', label: 'Orders', num: true },
              { key: 'discount', label: 'Discount', num: true, render: (p) => money(p.discount) },
              { key: 'revenue', label: 'Revenue', num: true, render: (p) => money(p.revenue) },
            ]}
            empty="No codes were used in this period."
          />
        </section>
      </div>
      <p className="body-sm dim cc-footnote">Visitors and funnel steps count browser sessions once per day. Team members browsing the store aren’t counted.</p>
    </div>
  );
}
