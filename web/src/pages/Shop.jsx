import { useMemo, useState } from 'react';
import { useParams, useSearchParams, useLocation } from 'react-router-dom';
import { Link } from '../lib/nav.jsx';
import { m } from 'motion/react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useCatalog } from '../state/catalog.js';
import { useTitle } from '../hooks/index.js';
import { ProductCard, ProductCardSkeleton } from '../components/product/ProductCard.jsx';
import FilterPanel from '../components/shop/FilterPanel.jsx';
import { readFilters, matches, sortProducts, activeCount, SORTS, PRICE_BUCKETS } from '../components/shop/filters.js';
import { Button, EmptyState, ErrorState, Select } from '../components/ui/index.jsx';
import { Drawer, DrawerHeader } from '../components/ui/Overlay.jsx';
import { LazyVideo } from '../components/ui/LazyVideo.jsx';
import { Img } from '../components/ui/Img.jsx';
import { LineReveal, Reveal } from '../motion/index.jsx';
import NotFound from './NotFound.jsx';
import { plural, dateShort } from '../lib/format.js';
import { ease } from '../motion/tokens.js';

const PAGE = 24;

export default function Shop() {
  const { category: catParam, slug: colParam } = useParams();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const catalog = useCatalog();
  const [sheet, setSheet] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const isCollection = pathname.startsWith('/collections/');
  const fixed = isCollection ? { collection: colParam } : catParam ? { category: catParam } : {};
  const f = readFilters(params, fixed);
  const collection = isCollection ? catalog.collection[colParam] : null;
  const category = catParam ? catalog.category[catParam] : null;

  const pool = useMemo(() => catalog.products.filter((p) => (!fixed.collection || p.collection === fixed.collection) && (!fixed.category || p.category === fixed.category)),
    [catalog.products, fixed.collection, fixed.category]);
  const results = useMemo(() => sortProducts(pool.filter((p) => matches(p, f)), f.sort), [pool, params.toString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const signature = params.toString() + pathname;

  const title = collection?.name || category?.name || (f.sort === 'new' ? 'New in' : f.sort === 'best' ? 'Bestsellers' : f.sale ? 'On sale' : 'Shop all');
  useTitle(title);

  const set = (key, value) => {
    const next = new URLSearchParams(params);
    const name = { inStock: 'stock' }[key] || key;
    if (Array.isArray(value)) value.length ? next.set(name, value.join(',')) : next.delete(name);
    else if (typeof value === 'boolean') value ? next.set(name, '1') : next.delete(name);
    else value && value !== 'featured' ? next.set(name, value) : next.delete(name);
    setParams(next, { replace: true, preventScrollReset: true });
    setLimit(PAGE);
  };
  const clearAll = () => {
    const next = new URLSearchParams();
    if (f.sort !== 'featured') next.set('sort', f.sort);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  if (!catalog.isLoading && ((isCollection && !collection) || (catParam && !category))) return <NotFound />;

  const chips = [
    ...(fixed.category ? [] : f.category.map((v) => ({ key: 'category', v, label: catalog.category[v]?.name || v }))),
    ...(fixed.collection ? [] : f.collection.map((v) => ({ key: 'collection', v, label: catalog.collection[v]?.name || v }))),
    ...f.size.map((v) => ({ key: 'size', v, label: `Size ${v}` })),
    ...f.color.map((v) => ({ key: 'color', v, label: v })),
    ...f.price.map((v) => ({ key: 'price', v, label: PRICE_BUCKETS.find((b) => b.key === v)?.label })),
    ...(f.inStock ? [{ key: 'inStock', label: 'In stock' }] : []),
    ...(f.sale ? [{ key: 'sale', label: 'On sale' }] : []),
  ];
  const nActive = activeCount(f, fixed);

  return (
    <div className="shop" style={collection ? { '--c-accent': collection.accent } : undefined}>
      {collection ? (
        <section className="col-hero" aria-labelledby="shop-title">
          <div className="col-hero-media">
            {collection.video ? <LazyVideo video={collection.video} poster={collection.cover?.src} label={`${collection.name} campaign film`} /> : (
              <>
                {/* the covers are portrait shots: a blurred copy fills the wide banner, the photo itself stands whole on the right */}
                <Img image={collection.cover} sizes="40vw" className="col-hero-backdrop" alt="" />
                <Img image={collection.cover} priority sizes="(min-width: 900px) 40vw, 100vw" className="col-hero-portrait" />
              </>
            )}
          </div>
          <div className="col-hero-shade" aria-hidden="true" />
          <div className="wrap col-hero-inner">
            <p className="meta">Collection {collection.number} · Released {dateShort(collection.releasedAt)}</p>
            <LineReveal as="h1" lines={[collection.name]} className="display-xl col-hero-title" inView={false} />
            <Reveal className="col-hero-copy" delay={0.25}>
              <p className="h3">{collection.tagline}</p>
              <p className="muted">{collection.description}</p>
            </Reveal>
          </div>
        </section>
      ) : (
        <header className="wrap shop-head">
          <nav className="crumbs meta" aria-label="Breadcrumb">
            <Link to="/">Home</Link><span aria-hidden="true">/</span>
            {category ? <><Link to="/shop">Shop</Link><span aria-hidden="true">/</span><span aria-current="page">{category.name}</span></> : <span aria-current="page">Shop</span>}
          </nav>
          <LineReveal as="h1" lines={[title]} className="display shop-title" inView={false} />
          {category && <p className="muted shop-desc">{category.description}</p>}
        </header>
      )}

      <div className="wrap shop-body">
        <aside className="shop-side" aria-label="Filters">
          <div className="shop-side-inner">
            <div className="spread shop-side-head">
              <p className="h4">Filter</p>
              {nActive > 0 && <button type="button" className="link-btn body-sm" onClick={clearAll}>Clear all</button>}
            </div>
            <FilterPanel pool={pool} filters={f} set={set} fixed={fixed} />
          </div>
        </aside>

        <div className="shop-main">
          <div className="shop-toolbar">
            <button type="button" className="shop-filter-btn" onClick={() => setSheet(true)}>
              <SlidersHorizontal size={16} /> Filter {nActive > 0 && <span className="num shop-filter-count">{nActive}</span>}
            </button>
            <p className="body-sm muted shop-count" aria-live="polite">{catalog.isLoading ? 'Loading pieces…' : plural(results.length, 'piece')}</p>
            <label className="shop-sort">
              <span className="sr-only">Sort by</span>
              <Select value={f.sort} onChange={(e) => set('sort', e.target.value)}>
                {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </Select>
            </label>
          </div>

          {chips.length > 0 && (
            <ul className="shop-chips" aria-label="Active filters">
              {chips.map((c) => (
                <li key={c.key + (c.v || '')}>
                  <button type="button" className="chip is-on" onClick={() => (c.v ? set(c.key, f[c.key].filter((x) => x !== c.v)) : set(c.key, false))} aria-label={`Remove filter ${c.label}`}>
                    {c.label} <X size={12} />
                  </button>
                </li>
              ))}
              <li><button type="button" className="link-btn body-sm" onClick={clearAll}>Clear all</button></li>
            </ul>
          )}

          {catalog.isError ? (
            <ErrorState error={catalog.error} onRetry={catalog.refetch} />
          ) : catalog.isLoading ? (
            <div className="shop-grid">{Array.from({ length: 9 }, (_, i) => <ProductCardSkeleton key={i} />)}</div>
          ) : results.length === 0 ? (
            <EmptyState
              title="Nothing matches these filters"
              action={<><Button onClick={clearAll}>Clear filters</Button><Button variant="ghost" to="/shop">See everything</Button></>}
            >
              {pool.length ? 'Try removing a size or a colour; the closest pieces are one filter away.' : 'This part of the store is being restocked. New pieces land here first.'}
            </EmptyState>
          ) : (
            <>
              <m.div key={signature} className="shop-grid" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.045 } } }}>
                {results.slice(0, limit).map((p, i) => (
                  <m.div key={p.id} variants={i < 12 ? { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: ease.out } } } : undefined}>
                    <ProductCard product={p} priority={i < 3} sizes="(min-width: 1280px) 24vw, (min-width: 768px) 32vw, 48vw" />
                  </m.div>
                ))}
              </m.div>
              {results.length > limit && (
                <div className="shop-more">
                  <p className="body-sm muted">Showing {limit} of {results.length}</p>
                  <Button variant="ghost" onClick={() => setLimit((l) => l + PAGE)}>Show more</Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Drawer open={sheet} onClose={() => setSheet(false)} label="Filters" side="right" className="filter-drawer">
        <DrawerHeader title="Filter" onClose={() => setSheet(false)}>
          {nActive > 0 && <button type="button" className="link-btn body-sm" onClick={clearAll}>Clear all</button>}
        </DrawerHeader>
        <div className="filter-drawer-body"><FilterPanel pool={pool} filters={f} set={set} fixed={fixed} /></div>
        <footer className="filter-drawer-foot">
          <Button block size="lg" onClick={() => setSheet(false)}>Show {plural(results.length, 'piece')}</Button>
        </footer>
      </Drawer>
    </div>
  );
}
