import { m } from 'motion/react';
import { ArrowUpRight, ArrowDownRight, ChevronLeft, ChevronRight, Search, Minus } from 'lucide-react';
import { Link } from '../lib/nav.jsx';
import { Badge, Button, Segmented } from '../components/ui/index.jsx';
import { Dialog } from '../components/ui/Overlay.jsx';
import { Counter } from '../motion/index.jsx';
import { Sparkline } from './charts.jsx';
import { cx, number } from '../lib/format.js';
import { ease } from '../motion/tokens.js';

export const RANGES = [
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: '90d', label: '90D' },
  { value: '12m', label: '12M' },
  { value: 'all', label: 'All' },
];
export const RANGE_TEXT = { '7d': 'last 7 days', '30d': 'last 30 days', '90d': 'last 90 days', '12m': 'last 12 months', all: 'since launch' };

export function PageHead({ kicker, title, children, sub }) {
  return (
    <header className="cc-head">
      <div className="cc-head-text">
        {kicker && <p className="meta">{kicker}</p>}
        <h1 className="cc-title">{title}</h1>
        {sub && <p className="body-sm muted">{sub}</p>}
      </div>
      {children && <div className="cc-head-actions">{children}</div>}
    </header>
  );
}

export function RangePicker({ value, onChange }) {
  return <Segmented size="sm" label="Date range" value={value} onChange={onChange} options={RANGES} />;
}

/** Stat tile: label · value (animated) · signed delta vs the previous period · sparkline. */
export function Kpi({ label, value, format, delta, goodWhenUp = true, spark, hint, index = 0 }) {
  const dir = delta == null ? 0 : delta > 0.05 ? 1 : delta < -0.05 ? -1 : 0;
  const good = dir === 0 ? null : (dir > 0) === goodWhenUp;
  return (
    <m.div className="cc-kpi cc-card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: ease.out, delay: index * 0.06 }}>
      <div className="cc-kpi-top">
        <p className="cc-kpi-label">{label}</p>
        {spark && <Sparkline values={spark} width={72} height={24} />}
      </div>
      <p className="cc-kpi-value"><Counter value={value || 0} format={format} /></p>
      {delta == null ? <span className="cc-delta muted">{hint || 'No earlier period'}</span> : (
        <span className={cx('cc-delta', good === true && 'is-good', good === false && 'is-bad')}>
          {dir > 0 ? <ArrowUpRight size={13} /> : dir < 0 ? <ArrowDownRight size={13} /> : <Minus size={13} />}
          {Math.abs(delta).toFixed(1)}% <span className="dim">vs previous</span>
        </span>
      )}
    </m.div>
  );
}

export const STATUS_TONE = { Pending: 'warn', Processing: 'info', Shipped: 'accent', Delivered: 'ok', Cancelled: 'danger', Paid: 'ok', Due: 'warn', Void: 'default' };
export function Status({ value }) {
  return <Badge tone={STATUS_TONE[value] || 'default'} dot>{value}</Badge>;
}

export function StockBadge({ status, stock }) {
  if (status === 'out') return <Badge tone="danger" dot>Out of stock</Badge>;
  if (status === 'low') return <Badge tone="warn" dot>Low · {stock}</Badge>;
  return <Badge tone="ok" dot>In stock</Badge>;
}

export function SearchBox({ value, onChange, placeholder = 'Search', label }) {
  return (
    <label className="cc-search">
      <Search size={15} aria-hidden="true" />
      <span className="sr-only">{label || placeholder}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} type="search" />
    </label>
  );
}

/** Tabs that filter a list (status, segment…), with counts. */
export function FilterTabs({ tabs, value, onChange, label }) {
  return (
    <div className="cc-tabs" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={value === t.value} className={cx('cc-tab', value === t.value && 'is-on')} onClick={() => onChange(t.value)}>
          {value === t.value && <m.span layoutId={`tab-${label}`} className="cc-tab-bg" transition={{ duration: 0.3, ease: ease.out }} />}
          <span className="cc-tab-label">{t.label}{t.count != null && <span className="cc-tab-n num">{number(t.count)}</span>}</span>
        </button>
      ))}
    </div>
  );
}

export function Pager({ page, pageSize, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav className="cc-pager" aria-label="Pages">
      <span className="body-sm muted num">{number((page - 1) * pageSize + 1)}–{number(Math.min(total, page * pageSize))} of {number(total)}</span>
      <button type="button" className="hs-arrow" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
      <span className="meta num">{page} / {pages}</span>
      <button type="button" className="hs-arrow" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
    </nav>
  );
}

/**
 * Data table: real <table> on desktop, stacked cards on phones (labels from the column headers).
 * columns: [{ key, label, render?, num?, className?, hideSm? }]
 */
export function DataTable({ columns, rows, rowKey = 'id', onRow, rowHref, loading, empty, dim }) {
  return (
    <div className={cx('cc-table-wrap', dim && 'is-dim')}>
      <table className="cc-table">
        <thead>
          <tr>{columns.map((c) => <th key={c.key} scope="col" className={cx(c.num && 'r', c.className, c.hideSm && 'hide-sm')}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {loading && !rows?.length ? (
            Array.from({ length: 6 }, (_, i) => (
              <tr key={i} className="cc-row-skel">{columns.map((c) => <td key={c.key}><span className="skeleton" style={{ height: 14, display: 'block', width: c.num ? '50%' : '70%', marginLeft: c.num ? 'auto' : 0 }} /></td>)}</tr>
            ))
          ) : rows?.length ? rows.map((r, i) => (
            <m.tr
              key={r[rowKey] ?? i}
              className={cx((onRow || rowHref) && 'is-link')}
              onClick={onRow ? () => onRow(r) : undefined}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: Math.min(i, 12) * 0.02 }}
            >
              {columns.map((c, ci) => (
                <td key={c.key} data-label={c.label} className={cx(c.num && 'r num', c.className, c.hideSm && 'hide-sm')}>
                  {ci === 0 && rowHref ? <Link to={rowHref(r)} className="cc-row-link" onClick={(e) => e.stopPropagation()}>{c.render ? c.render(r) : r[c.key]}</Link> : c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </m.tr>
          )) : (
            <tr><td colSpan={columns.length} className="cc-empty-cell">{empty}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/** Confirmation for destructive actions. */
export function Confirm({ open, onClose, title, children, confirmLabel = 'Confirm', onConfirm, busy, tone = 'danger' }) {
  return (
    <Dialog open={open} onClose={onClose} title={title} size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant={tone === 'danger' ? 'danger' : 'accent'} loading={busy} onClick={onConfirm}>{confirmLabel}</Button></>}>
      <div className="body-sm muted">{children}</div>
    </Dialog>
  );
}

