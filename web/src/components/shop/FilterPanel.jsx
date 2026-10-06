import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { m, AnimatePresence } from 'motion/react';
import { useCatalog, colorFamily } from '../../state/catalog.js';
import { PRICE_BUCKETS, APPAREL_SIZES, COLOR_FAMILIES, matches } from './filters.js';
import { Checkbox, Switch } from '../ui/index.jsx';
import { cx } from '../../lib/format.js';
import { dur, ease } from '../../motion/tokens.js';

function Group({ title, children, defaultOpen = true, count }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={cx('fgroup', open && 'is-open')}>
      <button type="button" className="fgroup-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{title}{count ? <span className="fgroup-count num">{count}</span> : null}</span>
        <ChevronDown size={15} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <m.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: dur.std, ease: ease.out }} style={{ overflow: 'hidden' }}>
            <div className="fgroup-body">{children}</div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** All filter controls. `pool` is the product set the page starts from; counts update as filters combine. */
export default function FilterPanel({ pool, filters, set, fixed = {} }) {
  const { categories, collections } = useCatalog();
  const count = (skip, test) => pool.filter((p) => matches(p, filters, skip) && test(p)).length;
  const toggle = (key, value) => {
    const cur = filters[key];
    set(key, cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]);
  };

  return (
    <div className="filters">
      {!fixed.category && (
        <Group title="Category" count={filters.category.length}>
          {categories.map((c) => {
            const n = count('category', (p) => p.category === c.slug);
            return <Checkbox key={c.slug} label={<>{c.name} <span className="dim num">{n}</span></>} checked={filters.category.includes(c.slug)} disabled={!n && !filters.category.includes(c.slug)} onChange={() => toggle('category', c.slug)} />;
          })}
        </Group>
      )}
      {!fixed.collection && (
        <Group title="Collection" count={filters.collection.length}>
          {collections.map((c) => {
            const n = count('collection', (p) => p.collection === c.slug);
            return (
              <Checkbox key={c.slug}
                label={<><span className="mega-dot" style={{ background: c.accent }} aria-hidden="true" />{c.name} <span className="dim num">{n}</span></>}
                checked={filters.collection.includes(c.slug)} disabled={!n && !filters.collection.includes(c.slug)} onChange={() => toggle('collection', c.slug)} />
            );
          })}
        </Group>
      )}
      <Group title="Size" count={filters.size.length}>
        <div className="fsizes">
          {APPAREL_SIZES.map((s) => {
            const n = count('size', (p) => p.sizes.includes(s));
            const on = filters.size.includes(s);
            return <button key={s} type="button" className={cx('fsize', on && 'is-on')} aria-pressed={on} disabled={!n && !on} onClick={() => toggle('size', s)}>{s}</button>;
          })}
        </div>
      </Group>
      <Group title="Colour" count={filters.color.length}>
        <div className="fcolors">
          {COLOR_FAMILIES.map((c) => {
            const n = count('color', (p) => p.colors.some((x) => colorFamily(x.hex) === c.key));
            const on = filters.color.includes(c.key);
            return (
              <button key={c.key} type="button" className={cx('fcolor', on && 'is-on')} aria-pressed={on} disabled={!n && !on} onClick={() => toggle('color', c.key)}>
                <span className="fcolor-swatch" style={{ background: c.hex }} aria-hidden="true" />{c.key} <span className="dim num">{n}</span>
              </button>
            );
          })}
        </div>
      </Group>
      <Group title="Price" count={filters.price.length}>
        {PRICE_BUCKETS.map((b) => {
          const n = count('price', (p) => b.test(p.price));
          return <Checkbox key={b.key} label={<>{b.label} <span className="dim num">{n}</span></>} checked={filters.price.includes(b.key)} disabled={!n && !filters.price.includes(b.key)} onChange={() => toggle('price', b.key)} />;
        })}
      </Group>
      <Group title="Availability">
        <label className="ftoggle"><span>In stock only</span><Switch checked={filters.inStock} onChange={(v) => set('inStock', v)} label="In stock only" /></label>
        <label className="ftoggle"><span>On sale <span className="dim num">{count('sale', (p) => p.compareAtPrice > p.price)}</span></span><Switch checked={filters.sale} onChange={(v) => set('sale', v)} label="On sale" /></label>
      </Group>
    </div>
  );
}
