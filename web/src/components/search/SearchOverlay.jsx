import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from '../../lib/nav.jsx';
import { m, AnimatePresence } from 'motion/react';
import { Search, X, ArrowRight, Clock, CornerDownLeft } from 'lucide-react';
import { useUI } from '../../state/ui.jsx';
import { useCatalog } from '../../state/catalog.js';
import { useFocusTrap, useScrollLock } from '../../hooks/index.js';
import { searchProducts, searchGroups } from '../../lib/search.js';
import { load, save } from '../../lib/storage.js';
import { Kbd, Price } from '../ui/index.jsx';
import { cx } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';
import { PieceImg } from '../product/PieceImg.jsx';

const RECENT = 'aura-recent-searches';
const POPULAR = ['hoodie', 'leather', 'denim', 'puffer', 'knit', 'baggy', 'hand-dyed'];

export function rememberSearch(q) {
  const t = q.trim();
  if (t.length < 2) return;
  save(RECENT, [t, ...load(RECENT, []).filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 5));
}

function Panel({ onClose }) {
  const ref = useRef(null);
  const input = useRef(null);
  const navigate = useNavigate();
  const catalog = useCatalog();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState(() => load(RECENT, []));
  useFocusTrap(ref, true, onClose);
  useScrollLock(true);

  const results = useMemo(() => searchProducts(catalog.products, q, catalog).slice(0, 8), [q, catalog]);
  const groups = useMemo(() => searchGroups(q, catalog), [q, catalog]);
  const entries = useMemo(() => [
    ...groups.collections.map((c) => ({ kind: 'collection', key: `c-${c.slug}`, to: `/collections/${c.slug}`, item: c })),
    ...groups.categories.map((c) => ({ kind: 'category', key: `k-${c.slug}`, to: `/shop/${c.slug}`, item: c })),
    ...results.map((p) => ({ kind: 'product', key: `p-${p.id}`, to: `/product/${p.slug}`, item: p })),
  ], [groups, results]);

  useEffect(() => { setActive(0); }, [q]);

  const go = (to) => { rememberSearch(q); onClose(); navigate(to); };
  const submit = () => {
    if (entries[active] && q.trim()) return go(entries[active].to);
    if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`);
  };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(entries.length - 1, a + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    if (e.key === 'Enter') { e.preventDefault(); if (e.metaKey || e.ctrlKey) go(`/search?q=${encodeURIComponent(q.trim())}`); else submit(); }
  };
  const typed = q.trim().length > 0;

  return (
    <m.div
      ref={ref}
      className="search"
      role="dialog"
      aria-modal="true"
      aria-label="Search the store"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      transition={{ duration: 0.25 }}
    >
      <m.div className="search-panel" initial={{ y: -24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.45, ease: ease.out }}>
        <div className="wrap">
          <div className="search-bar">
            <Search size={22} strokeWidth={1.5} aria-hidden="true" />
            <input
              ref={input}
              data-autofocus
              className="search-input"
              placeholder="Search pieces, collections, materials"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={onKey}
              role="combobox"
              aria-expanded={typed}
              aria-controls="search-results"
              aria-activedescendant={typed && entries[active] ? entries[active].key : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              spellCheck="false"
            />
            {q && <button type="button" className="icon-btn" aria-label="Clear" onClick={() => { setQ(''); input.current?.focus(); }}><X size={18} /></button>}
            <button type="button" className="search-close meta" onClick={onClose}>Close <Kbd>Esc</Kbd></button>
          </div>

          <div className="search-body" id="search-results" role="listbox" aria-label="Results">
            {!typed && (
              <div className="search-idle">
                {recent.length > 0 && (
                  <div>
                    <div className="spread"><p className="meta">Recent</p><button type="button" className="link-btn meta" onClick={() => { save(RECENT, []); setRecent([]); }}>Clear</button></div>
                    <ul className="search-chips">
                      {recent.map((r) => <li key={r}><button type="button" className="chip" onClick={() => setQ(r)}><Clock size={12} /> {r}</button></li>)}
                    </ul>
                  </div>
                )}
                <div>
                  <p className="meta">Popular</p>
                  <ul className="search-chips">
                    {POPULAR.map((r) => <li key={r}><button type="button" className="chip" onClick={() => setQ(r)}>{r}</button></li>)}
                  </ul>
                </div>
                <div>
                  <p className="meta">Collections</p>
                  <ul className="search-cols">
                    {catalog.collections.map((c) => (
                      <li key={c.slug}>
                        <Link to={`/collections/${c.slug}`} onClick={onClose} className="search-col">
                          <span className="mega-dot" style={{ background: c.accent }} />
                          <span>{c.name}</span>
                          <span className="dim body-sm">{c.tagline}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {typed && entries.length === 0 && (
              <div className="search-none">
                <p className="h3">Nothing matches “{q.trim()}”</p>
                <p className="muted">Try a piece (hoodie, parka), a material (merino, nylon) or a collection (Eclipse, Monolith).</p>
                <ul className="search-chips">
                  {POPULAR.slice(0, 4).map((r) => <li key={r}><button type="button" className="chip" onClick={() => setQ(r)}>{r}</button></li>)}
                </ul>
              </div>
            )}

            {typed && entries.length > 0 && (
              <div className="search-results">
                {(groups.collections.length > 0 || groups.categories.length > 0) && (
                  <ul className="search-groups">
                    {entries.filter((e) => e.kind !== 'product').map((e) => {
                      const i = entries.indexOf(e);
                      return (
                        <li key={e.key} id={e.key} role="option" aria-selected={i === active}>
                          <Link to={e.to} onClick={(ev) => { ev.preventDefault(); go(e.to); }} className={cx('search-group', i === active && 'is-active')} onMouseEnter={() => setActive(i)}>
                            <span className="meta">{e.kind === 'collection' ? 'Collection' : 'Category'}</span>
                            <span>{e.item.name}</span>
                            <ArrowRight size={14} />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <ul className="search-products">
                  {entries.filter((e) => e.kind === 'product').map((e) => {
                    const i = entries.indexOf(e);
                    const p = e.item;
                    return (
                      <li key={e.key} id={e.key} role="option" aria-selected={i === active}>
                        <Link to={e.to} onClick={(ev) => { ev.preventDefault(); go(e.to); }} className={cx('search-product', i === active && 'is-active')} onMouseEnter={() => setActive(i)}>
                          <PieceImg product={p} ratio="4 / 5" sizes="64px" />
                          <span className="search-product-text">
                            <span className="search-product-name">{p.name}</span>
                            <span className="meta">{catalog.collection[p.collection]?.name} · {catalog.category[p.category]?.name}</span>
                          </span>
                          <Price price={p.price} compareAt={p.compareAtPrice} />
                          {i === active && <CornerDownLeft size={14} className="dim" aria-hidden="true" />}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <button type="button" className="search-all" onClick={() => go(`/search?q=${encodeURIComponent(q.trim())}`)}>
                  See all results for “{q.trim()}” <ArrowRight size={15} />
                </button>
              </div>
            )}
          </div>
        </div>
      </m.div>
      <button type="button" className="search-scrim" aria-label="Close search" tabIndex={-1} onClick={onClose} />
    </m.div>
  );
}

export default function SearchOverlay() {
  const ui = useUI();
  return createPortal(<AnimatePresence>{ui.searchOpen && <Panel key="search" onClose={ui.closeSearch} />}</AnimatePresence>, document.body);
}
