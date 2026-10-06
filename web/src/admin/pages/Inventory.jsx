import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, PackagePlus } from 'lucide-react';
import { useAdmin, useAdminAction } from '../api.js';
import { PageHead, FilterTabs, SearchBox, DataTable, StockBadge } from '../components.jsx';
import { Button, ErrorState, Field, Input, Segmented, Select, Skeleton } from '../../components/ui/index.jsx';
import { Dialog } from '../../components/ui/Overlay.jsx';
import { Img } from '../../components/ui/Img.jsx';
import { money, number, dateTime, cx } from '../../lib/format.js';

const REASONS = [
  { value: 'restock', label: 'Restock from production' },
  { value: 'return', label: 'Customer return' },
  { value: 'correction', label: 'Count correction' },
  { value: 'damaged', label: 'Damaged or lost' },
];

function AdjustDialog({ item, onClose }) {
  const [mode, setMode] = useState('add');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('restock');
  const [note, setNote] = useState('');
  const act = useAdminAction('stock_adjust', { success: 'Stock updated', onSuccess: onClose });
  useEffect(() => { setMode('add'); setQty(item?.suggestedReorder ? String(item.suggestedReorder) : ''); setReason('restock'); setNote(''); }, [item]);
  if (!item) return <Dialog open={false} onClose={onClose} title="" />;
  const n = Math.max(0, parseInt(qty || '0', 10));
  const after = mode === 'add' ? item.stock + n : mode === 'remove' ? Math.max(0, item.stock - n) : n;
  const submit = () => act.mutate(mode === 'set' ? { id: item.id, set: n, reason, note } : { id: item.id, delta: mode === 'add' ? n : -n, reason, note });
  return (
    <Dialog open={!!item} onClose={onClose} title={`Adjust stock · ${item.name}`} description={`${item.sku || ''} · ${number(item.stock)} on hand now`} size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="accent" onClick={submit} loading={act.isPending} disabled={after === item.stock}>Save · {number(after)} on hand</Button></>}>
      <div className="stack" style={{ '--stack': '16px' }}>
        <Segmented label="Adjustment" value={mode} onChange={setMode} options={[{ value: 'add', label: 'Add' }, { value: 'remove', label: 'Remove' }, { value: 'set', label: 'Set to' }]} />
        <Field label="Quantity" htmlFor="adj-q" hint={item.suggestedReorder ? `Suggested reorder: ${item.suggestedReorder} (45 days of current sales).` : undefined}>
          <Input id="adj-q" type="number" min="0" step="1" value={qty} onChange={(e) => setQty(e.target.value)} data-autofocus />
        </Field>
        <Field label="Reason" htmlFor="adj-r"><Select id="adj-r" value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select></Field>
        <Field label="Note" htmlFor="adj-n" optional><Input id="adj-n" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Production run 3, carton count…" /></Field>
        {item.stock === 0 && after > 0 && <p className="body-sm muted">Customers who saved this piece will get a back-in-stock message.</p>}
      </div>
    </Dialog>
  );
}

export default function Inventory() {
  const q = useAdmin('inventory');
  const [params] = useSearchParams();
  const [tab, setTab] = useState('');
  const [term, setTerm] = useState('');
  const [editing, setEditing] = useState(null);
  const d = q.data;
  const focus = +params.get('focus') || null;
  useEffect(() => { if (focus && d) setEditing(d.items.find((i) => i.id === focus) || null); }, [focus, d]);

  const rows = useMemo(() => (d?.items || [])
    .filter((i) => !tab || i.stockStatus === tab)
    .filter((i) => !term || `${i.name} ${i.sku}`.toLowerCase().includes(term.toLowerCase())), [d, tab, term]);
  if (q.isError && !d) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const s = d?.summary;
  const urgent = (d?.items || []).filter((i) => i.stockStatus !== 'in' && i.status === 'active');

  return (
    <div className="cc-page">
      <PageHead kicker="Stock" title="Inventory" sub={s ? `Low-stock line: ${s.threshold} pieces. Change it in Settings.` : ' '} />
      <div className="cc-stats">
        {!s ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} style={{ height: 70 }} />) : (
          <>
            <div className="cc-stat"><p className="cc-kpi-label">Pieces on hand</p><p className="cc-stat-value">{number(s.units)}</p></div>
            <div className="cc-stat"><p className="cc-kpi-label">Stock value at retail</p><p className="cc-stat-value">{money(Math.round(s.value))}</p></div>
            <div className="cc-stat"><p className="cc-kpi-label">Low stock</p><p className={cx('cc-stat-value', s.low && 'cc-warn')}>{s.low}</p></div>
            <div className="cc-stat"><p className="cc-kpi-label">Out of stock</p><p className={cx('cc-stat-value', s.out && 'cc-danger')}>{s.out}</p></div>
          </>
        )}
      </div>

      {urgent.length > 0 && (
        <section className="cc-alerts" aria-label="Stock alerts">
          {urgent.slice(0, 4).map((i) => (
            <div key={i.id} className={cx('cc-alert', i.stockStatus === 'out' && 'is-out')}>
              <AlertTriangle size={16} />
              <span className="grow"><b>{i.name}</b> <span className="muted">{i.stockStatus === 'out' ? 'is sold out' : `has ${i.stock} left`}{i.daysOfCover != null && i.stockStatus !== 'out' ? ` · about ${i.daysOfCover} days of sales` : ''}</span></span>
              <Button size="sm" variant="ghost" icon={<PackagePlus size={14} />} onClick={() => setEditing(i)}>Restock</Button>
            </div>
          ))}
        </section>
      )}

      <div className="cc-toolbar">
        <FilterTabs label="Stock level" value={tab} onChange={setTab} tabs={[
          { value: '', label: 'All', count: d?.items.length }, { value: 'low', label: 'Low', count: s?.low }, { value: 'out', label: 'Out', count: s?.out }, { value: 'in', label: 'Healthy' },
        ]} />
        <div className="cc-toolbar-row"><SearchBox value={term} onChange={setTerm} placeholder="Product or SKU" /></div>
      </div>

      <div className="cc-card cc-card--flush">
        <DataTable
          loading={q.isLoading}
          rows={rows}
          onRow={(i) => setEditing(i)}
          columns={[
            { key: 'name', label: 'Product', render: (i) => (
              <span className="cc-prod"><Img image={i.image} ratio="4 / 5" sizes="40px" className="cc-prod-img" />
                <span className="cc-prod-text"><b>{i.name}</b><span className="meta">{i.sku || '—'}{i.status !== 'active' ? ` · ${i.status}` : ''}</span></span></span>
            ) },
            { key: 'stock', label: 'On hand', num: true, render: (i) => <b>{number(i.stock)}</b> },
            { key: 'status', label: 'Status', render: (i) => <StockBadge status={i.stockStatus} stock={i.stock} /> },
            { key: 'sold30', label: 'Sold · 30d', num: true, hideSm: true },
            { key: 'cover', label: 'Days of cover', render: (i) => (
              i.daysOfCover == null ? <span className="dim">No recent sales</span> : (
                <span className="cc-cover"><span className="cc-cover-track"><span className={cx('cc-cover-bar', i.daysOfCover < 14 && 'is-warn', i.daysOfCover < 5 && 'is-danger')} style={{ transform: `scaleX(${Math.min(1, i.daysOfCover / 90)})` }} /></span><span className="num">{i.daysOfCover > 365 ? '365+' : i.daysOfCover} d</span></span>
              )
            ), hideSm: true },
            { key: 'suggestedReorder', label: 'Reorder', num: true, render: (i) => (i.suggestedReorder ? <span className="cc-warn num">+{i.suggestedReorder}</span> : <span className="dim">—</span>), hideSm: true },
            { key: 'act', label: '', render: (i) => <Button size="sm" variant="quiet" onClick={(e) => { e.stopPropagation(); setEditing(i); }}>Adjust</Button> },
          ]}
          empty="Nothing matches."
        />
      </div>

      <section className="cc-card">
        <h2 className="chart-title">Recent adjustments</h2>
        {!d ? <Skeleton style={{ height: 160 }} /> : d.log.length === 0 ? <p className="body-sm muted">Restocks and corrections appear here. Sales are tracked on each order.</p> : (
          <ul className="cc-history">
            {d.log.map((l, i) => (
              <li key={i}>
                <span className={cx('num', l.delta > 0 ? 'cc-up' : 'cc-down')}>{l.delta > 0 ? '+' : ''}{l.delta}</span>
                <span className="grow"><b>{l.name}</b> <span className="muted">{l.reason}{l.note ? ` · ${l.note}` : ''} · {l.stock_after} after</span></span>
                <span className="meta dim">{dateTime(l.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <AdjustDialog item={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
