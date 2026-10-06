import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Link } from '../lib/nav.jsx';
import { Search } from 'lucide-react';
import { useCatalog } from '../state/catalog.js';
import { useTitle, useDebounced } from '../hooks/index.js';
import { searchProducts, searchGroups } from '../lib/search.js';
import { rememberSearch } from '../components/search/SearchOverlay.jsx';
import { ProductCard, ProductCardSkeleton } from '../components/product/ProductCard.jsx';
import { Button, EmptyState } from '../components/ui/index.jsx';
import { plural } from '../lib/format.js';

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const catalog = useCatalog();
  const [q, setQ] = useState(params.get('q') || '');
  const dq = useDebounced(q, 160);
  useTitle(dq ? `“${dq}”` : 'Search');

  useEffect(() => {
    const next = dq.trim() ? { q: dq.trim() } : {};
    setParams(next, { replace: true });
    if (dq.trim()) rememberSearch(dq);
  }, [dq, setParams]);

  const results = useMemo(() => searchProducts(catalog.products, dq, catalog), [dq, catalog]);
  const groups = useMemo(() => searchGroups(dq, catalog), [dq, catalog]);

  return (
    <div className="wrap search-page">
      <header className="shop-head">
        <p className="meta">Search</p>
        <label className="search-page-bar">
          <Search size={26} strokeWidth={1.4} aria-hidden="true" />
          <span className="sr-only">Search the store</span>
          <input className="search-page-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What are you looking for?" autoFocus />
        </label>
        {dq && !catalog.isLoading && <p className="body-sm muted" aria-live="polite">{plural(results.length, 'piece')} for “{dq}”</p>}
        {(groups.collections.length > 0 || groups.categories.length > 0) && (
          <ul className="search-chips" style={{ marginTop: 14 }}>
            {groups.collections.map((c) => <li key={c.slug}><Link className="chip" to={`/collections/${c.slug}`}>Collection · {c.name}</Link></li>)}
            {groups.categories.map((c) => <li key={c.slug}><Link className="chip" to={`/shop/${c.slug}`}>Category · {c.name}</Link></li>)}
          </ul>
        )}
      </header>
      {catalog.isLoading ? (
        <div className="shop-grid shop-grid--4">{Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}</div>
      ) : !dq.trim() ? (
        <EmptyState title="Search the whole store" action={<Button variant="ghost" to="/shop">Browse everything</Button>}>
          Names, collections, materials and colours all work: try “merino”, “violet” or “reflective”.
        </EmptyState>
      ) : results.length === 0 ? (
        <EmptyState title={`Nothing matches “${dq}”`} action={<><Button to="/shop">Browse everything</Button><Button variant="ghost" to="/collections">See the collections</Button></>}>
          Check the spelling, or search for a broader word like “jacket” or “tee”.
        </EmptyState>
      ) : (
        <div className="shop-grid shop-grid--4">{results.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}</div>
      )}
    </div>
  );
}
