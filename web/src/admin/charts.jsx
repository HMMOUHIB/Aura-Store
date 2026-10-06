import { useEffect, useMemo, useRef, useState, useId } from 'react';
import { m } from 'motion/react';
import { area as d3area, line as d3line, curveMonotoneX } from 'd3-shape';
import { Table2, BarChart3 } from 'lucide-react';
import { cx } from '../lib/format.js';
import { ease } from '../motion/tokens.js';

/*
 * Aura chart kit — plain SVG, validated palette (dark surface #111113):
 *   categorical  violet #8b6cff · teal #2a9d8c · amber #b97f17 · rose #d0577f
 *   ordinal      #4a36a6 → #6149d0 → #7c62f0 → #a690ff → #cfc3ff   (funnel stages)
 *   comparison   neutral #5c5c64 (previous period)
 * One axis per chart, 2px lines, ≤24px bars with a 4px rounded data end, hairline grid,
 * a 2px surface gap between touching fills, a legend for ≥2 series, a table view for every chart.
 */
export const SERIES = ['#8b6cff', '#2a9d8c', '#b97f17', '#d0577f'];
export const ORDINAL = ['#4a36a6', '#6149d0', '#7c62f0', '#a690ff', '#cfc3ff'];
export const COMPARE = '#5c5c64';
const SURFACE = '#111113';

export function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

/** Every `every`-th x label plus the last one, skipping a regular label that would crowd the last. */
const showTick = (i, n, every) => i === n - 1 || (i % every === 0 && n - 1 - i >= Math.ceil(every * 0.7));

/** Clean axis ticks: 0 / 2,000 / 4,000 … */
export function niceTicks(max, count = 4) {
  if (!max || max <= 0) return [0, 1];
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => s >= raw) || raw;
  const top = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(v);
  return ticks;
}

const parseDay = (s) => new Date(`${s}T00:00:00`);
export function dateLabel(s, gran, long) {
  const d = parseDay(s);
  if (gran === 'month') return d.toLocaleDateString('en-GB', { month: 'short', year: long ? 'numeric' : '2-digit' });
  if (gran === 'week') return (long ? 'Week of ' : '') + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return d.toLocaleDateString('en-GB', long ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' });
}

/** Card wrapper: title, legend, and a switch between the chart and its table. */
export function ChartFrame({ title, subtitle, legend, table, children, actions, className }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className={cx('cc-card chart-frame', className)}>
      <header className="chart-head">
        <div>
          <h2 className="chart-title">{title}</h2>
          {subtitle && <p className="chart-sub">{subtitle}</p>}
        </div>
        <div className="chart-tools">
          {actions}
          {table && (
            <button type="button" className="chart-toggle" onClick={() => setAsTable(!asTable)} aria-pressed={asTable} title={asTable ? 'Show chart' : 'Show as table'}>
              {asTable ? <BarChart3 size={15} /> : <Table2 size={15} />}
              <span className="sr-only">{asTable ? 'Show chart' : 'Show as table'}</span>
            </button>
          )}
        </div>
      </header>
      {legend && !asTable && (
        <ul className="chart-legend">
          {legend.map((l) => <li key={l.label}><span className="chart-key" style={{ background: l.color }} />{l.label}</li>)}
        </ul>
      )}
      {asTable && table ? <ChartTable {...table} /> : children}
    </section>
  );
}

function ChartTable({ columns, rows }) {
  return (
    <div className="chart-table-wrap">
      <table className="chart-table">
        <thead><tr>{columns.map((c) => <th key={c.key} scope="col" className={c.num ? 'r' : undefined}>{c.label}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{columns.map((c) => <td key={c.key} className={c.num ? 'r num' : undefined}>{c.format ? c.format(r[c.key], r) : r[c.key]}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

/**
 * Time series on one axis. `series`: [{ key, label, color, values?: data rows key }] — the first is
 * the main series (area wash + 2px line); a `compare` series is drawn as a quiet gray line.
 */
export function TimeChart({ data, keyName = 'revenue', compare, height = 240, format = (v) => v, gran = 'day', label = 'Revenue', color = SERIES[0] }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const gid = useId().replace(/:/g, '');
  const pad = { l: 52, r: 12, t: 12, b: 26 };
  const W = Math.max(w, 280);
  const H = height;
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const n = data.length;
  const vals = data.map((d) => +d[keyName] || 0);
  const cmp = compare ? compare.map((d) => +d[keyName] || 0) : null;
  const ticks = niceTicks(Math.max(1, ...vals, ...(cmp || [])));
  const yMax = ticks[ticks.length - 1];
  const x = (i) => pad.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v) => pad.t + ih - (v / yMax) * ih;

  // The last bucket always contains "now", so it is still filling up: draw it dashed, not as a drop.
  const partial = n > 2;
  const paths = useMemo(() => {
    const pts = vals.map((v, i) => [x(i), y(v)]);
    const done = partial ? pts.slice(0, -1) : pts;
    const ln = d3line().curve(curveMonotoneX)(done) || '';
    const ar = d3area().curve(curveMonotoneX).x((p) => p[0]).y0(pad.t + ih).y1((p) => p[1])(done) || '';
    const tail = partial ? `M${pts[n - 2][0]},${pts[n - 2][1]}L${pts[n - 1][0]},${pts[n - 1][1]}` : null;
    const cl = cmp ? d3line().curve(curveMonotoneX)(cmp.slice(0, n).map((v, i) => [x(i), y(v)])) : null;
    return { ln, ar, tail, cl };
  }, [vals.join(','), cmp?.join(','), W, H]); // eslint-disable-line react-hooks/exhaustive-deps

  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 72))));
  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = Math.round(((px - pad.l) / iw) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };
  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); setHover((h) => Math.min(n - 1, (h ?? -1) + 1)); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setHover((h) => Math.max(0, (h ?? n) - 1)); }
  };
  const h = hover != null ? data[hover] : null;

  return (
    <div ref={ref} className="chart" style={{ height: H }}>
      {w > 0 && (
        <svg width={W} height={H} role="img" aria-label={`${label} over time`} tabIndex={0} onKeyDown={onKey} onBlur={() => setHover(null)}
          onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          <defs>
            <linearGradient id={`g${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity="0.22" />
              <stop offset="1" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="chart-grid" />
              <text x={pad.l - 10} y={y(t)} className="chart-axis" textAnchor="end" dominantBaseline="middle">{format(t, true)}</text>
            </g>
          ))}
          {data.map((d, i) => showTick(i, n, every) && (
            <text key={d.date} x={x(i)} y={H - 6} className="chart-axis" textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{dateLabel(d.date, gran)}</text>
          ))}
          {paths.cl && <path d={paths.cl} fill="none" stroke={COMPARE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />}
          <m.path d={paths.ar} fill={`url(#g${gid})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.3 }} />
          <m.path d={paths.ln} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: ease.inOut }} />
          {paths.tail && <m.path d={paths.tail} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeDasharray="2 5"
            initial={{ opacity: 0 }} animate={{ opacity: 0.9 }} transition={{ duration: 0.4, delay: 1.05 }} />}
          {n > 0 && <circle cx={x(n - 1)} cy={y(vals[n - 1])} r="4" fill={color} stroke={SURFACE} strokeWidth="2" />}
          {h && (
            <g pointerEvents="none">
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} className="chart-cross" />
              {cmp && cmp[hover] != null && <circle cx={x(hover)} cy={y(cmp[hover])} r="4" fill={COMPARE} stroke={SURFACE} strokeWidth="2" />}
              <circle cx={x(hover)} cy={y(vals[hover])} r="5" fill={color} stroke={SURFACE} strokeWidth="2" />
            </g>
          )}
        </svg>
      )}
      {h && (
        <div className="chart-tip" style={{ left: Math.min(Math.max(x(hover), 90), W - 90), top: Math.max(8, y(vals[hover]) - 70) }} role="status">
          <p className="chart-tip-date">{dateLabel(h.date, gran, true)}{partial && hover === n - 1 ? ' · so far' : ''}</p>
          <p className="chart-tip-row"><span className="chart-key" style={{ background: color }} />{label}<b>{format(vals[hover])}</b></p>
          {cmp && cmp[hover] != null && <p className="chart-tip-row"><span className="chart-key" style={{ background: COMPARE }} />Previous period<b>{format(cmp[hover])}</b></p>}
        </div>
      )}
    </div>
  );
}

/** Columns, optionally stacked (series → [{key,label,color}]), each with a 4px rounded top and a 2px gap. */
export function ColumnChart({ data, series, height = 220, gran = 'day', format = (v) => v }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const pad = { l: 44, r: 8, t: 10, b: 26 };
  const W = Math.max(w, 260);
  const H = height;
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const n = data.length;
  const totals = data.map((d) => series.reduce((s, k) => s + (+d[k.key] || 0), 0));
  const ticks = niceTicks(Math.max(1, ...totals));
  const yMax = ticks[ticks.length - 1];
  const band = iw / Math.max(1, n);
  const bw = Math.max(2, Math.min(24, band * 0.62));
  const y = (v) => (v / yMax) * ih;
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 64))));

  return (
    <div ref={ref} className="chart" style={{ height: H }}>
      {w > 0 && (
        <svg width={W} height={H} role="img" aria-label={series.map((s) => s.label).join(' and ')} onPointerLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={pad.t + ih - y(t)} y2={pad.t + ih - y(t)} className="chart-grid" />
              <text x={pad.l - 8} y={pad.t + ih - y(t)} className="chart-axis" textAnchor="end" dominantBaseline="middle">{format(t, true)}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const cx0 = pad.l + band * i + band / 2;
            let acc = 0;
            const segs = series.map((s, si) => {
              const v = +d[s.key] || 0;
              const hgt = y(v);
              const top = pad.t + ih - acc - hgt;
              acc += hgt;
              if (hgt <= 0) return null;
              const last = si === series.length - 1 || series.slice(si + 1).every((x) => !(+d[x.key]));
              const gap = si > 0 ? 2 : 0;
              const hh = Math.max(0, hgt - gap);
              const r = last ? Math.min(4, hh / 2, bw / 2) : 0;
              const xL = cx0 - bw / 2;
              const path = `M${xL},${top + hh}V${top + r}${r ? `Q${xL},${top} ${xL + r},${top}` : ''}H${xL + bw - r}${r ? `Q${xL + bw},${top} ${xL + bw},${top + r}` : ''}V${top + hh}Z`;
              return <m.path key={s.key} d={path} fill={s.color} opacity={hover == null || hover === i ? 1 : 0.45}
                initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} style={{ transformOrigin: `${cx0}px ${pad.t + ih}px` }}
                transition={{ duration: 0.6, ease: ease.out, delay: Math.min(0.4, i * 0.012) }} />;
            });
            return (
              <g key={d.date || i}>
                {segs}
                <rect x={cx0 - band / 2} y={pad.t} width={band} height={ih} fill="transparent" onPointerEnter={() => setHover(i)} />
                {showTick(i, n, every) && <text x={cx0} y={H - 6} className="chart-axis" textAnchor="middle">{d.date ? dateLabel(d.date, gran) : d.label}</text>}
              </g>
            );
          })}
        </svg>
      )}
      {hover != null && data[hover] && (
        <div className="chart-tip" style={{ left: Math.min(Math.max(pad.l + band * hover + band / 2, 90), W - 90), top: 8 }} role="status">
          <p className="chart-tip-date">{data[hover].date ? dateLabel(data[hover].date, gran, true) : data[hover].label}</p>
          {series.map((s) => <p key={s.key} className="chart-tip-row"><span className="chart-key" style={{ background: s.color }} />{s.label}<b>{format(+data[hover][s.key] || 0)}</b></p>)}
        </div>
      )}
    </div>
  );
}

/** Ranked horizontal bars, one colour, value at the tip. */
export function BarList({ rows, format = (v) => v, color = SERIES[0], max, sub }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="barlist">
      {rows.map((r, i) => (
        <li key={r.key || r.label} className="barlist-row">
          <span className="barlist-label">{r.marker && <span className="barlist-marker" style={{ background: r.marker }} aria-hidden="true" />}{r.label}</span>
          <span className="barlist-track">
            <m.span className="barlist-bar" style={{ background: color }} initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0.004, r.value / top) }} transition={{ duration: 0.8, ease: ease.out, delay: i * 0.05 }} />
          </span>
          <span className="barlist-value num">{format(r.value)}{sub && <span className="barlist-sub">{sub(r)}</span>}</span>
        </li>
      ))}
    </ul>
  );
}

/** Conversion funnel: one bar per stage on the ordinal ramp, with step and overall conversion. */
export function Funnel({ stages }) {
  const first = stages[0]?.value || 1;
  return (
    <ol className="funnel">
      {stages.map((s, i) => {
        const prev = i ? stages[i - 1].value : null;
        return (
          <li key={s.stage} className="funnel-row">
            <div className="funnel-head">
              <span className="funnel-stage">{s.stage}</span>
              <span className="num funnel-value">{s.value.toLocaleString('en-IE')}</span>
            </div>
            <div className="funnel-track">
              <m.span className="funnel-bar" style={{ background: ORDINAL[i] }} initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0.006, s.value / first) }} transition={{ duration: 0.9, ease: ease.out, delay: i * 0.08 }} />
            </div>
            <div className="funnel-meta">
              <span>{i ? `${prev ? ((s.value / prev) * 100).toFixed(1) : '0'}% of previous step` : 'Sessions'}</span>
              <span className="num">{((s.value / first) * 100).toFixed(i ? 1 : 0)}% of visitors</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Tiny trend line: de-emphasis gray, the latest point in the accent. */
export function Sparkline({ values, width = 110, height = 32, color = SERIES[0] }) {
  if (!values?.length) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const x = (i) => (values.length === 1 ? width / 2 : (i / (values.length - 1)) * (width - 6) + 3);
  const y = (v) => height - 4 - ((v - min) / (max - min || 1)) * (height - 8);
  const d = d3line().curve(curveMonotoneX)(values.map((v, i) => [x(i), y(v)]));
  return (
    <svg width={width} height={height} className="spark" aria-hidden="true">
      <path d={d} fill="none" stroke={COMPARE} strokeWidth="1.5" strokeLinecap="round" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r="3.5" fill={color} stroke={SURFACE} strokeWidth="2" />
    </svg>
  );
}
