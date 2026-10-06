const eur = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });
const eur0 = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const int = new Intl.NumberFormat('en-IE');
const compact = new Intl.NumberFormat('en-IE', { notation: 'compact', maximumFractionDigits: 1 });

/** €1,234.50 — whole euros drop the cents (€110 rather than €110.00) */
export const money = (v) => (Number.isInteger(+v) ? eur0 : eur).format(+v || 0);
export const moneyExact = (v) => eur.format(+v || 0);
export const moneyCompact = (v) => (Math.abs(v) >= 10000 ? '€' + compact.format(v) : eur0.format(Math.round(v)));
export const number = (v) => int.format(+v || 0);
export const percent = (v, digits = 1) => (v == null ? '—' : `${(+v).toFixed(digits)}%`);

export const plural = (n, one, many = one + 's') => `${number(n)} ${n === 1 ? one : many}`;

const parse = (d) => (d instanceof Date ? d : new Date(String(d).replace(' ', 'T')));

export function dateShort(d) {
  return parse(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
export function dateMonth(d) {
  return parse(d).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}
export function dateTime(d) {
  const x = parse(d);
  return `${x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${x.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}

export function timeAgo(d) {
  const s = Math.round((Date.now() - parse(d).getTime()) / 1000);
  if (s < 45) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) { const h = Math.round(s / 3600); return `${h} h ago`; }
  const days = Math.round(s / 86400);
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return dateShort(d);
}

export const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('');

export const titleCase = (s = '') => s.replace(/(^|[\s-])\w/g, (m) => m.toUpperCase()).replace(/-/g, ' ');

export const cx = (...parts) => parts.filter(Boolean).join(' ');
