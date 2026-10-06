import { useMemo, useState } from 'react';
import { Plus, Star } from 'lucide-react';
import { useNavigate } from '../../lib/nav.jsx';
import { useAdmin } from '../api.js';
import { PageHead, FilterTabs, SearchBox, DataTable, StockBadge } from '../components.jsx';
import { Badge, Button, ErrorState, Price, Select } from '../../components/ui/index.jsx';
import { Img } from '../../components/ui/Img.jsx';
import { money, number, titleCase } from '../../lib/format.js';

const SORTS = {
  new: (a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''),
  units: (a, b) => b.unitsSold - a.unitsSold,
  revenue: (a, b) => b.revenue - a.revenue,
  price: (a, b) => b.price - a.price,
  stock: (a, b) => a.stock - b.stock,
  name: (a, b) => a.name.localeCompare(b.name),
};

export default function Products() {
  const navigate = useNavigate();
  const q = useAdmin('products');
  const [tab, setTab] = useState('all');
  const [term, setTerm] = useState('');
  const [cat, setCat] = useState('');
  const [col, setCol] = useState('');
  const [stock, setStock] = useState('');
  const [sort, setSort] = useState('new');
  const all = useMemo(() => q.data?.products || [], [q.data]);

  const counts = useMemo(() => ({
    all: all.length,
    active: all.filter((p) => p.status === 'active').length,
    draft: all.filter((p) => p.status === 'draft').length,
    archived: all.filter((p) => p.status === 'archived').length,
  }), [all]);

  const rows = useMemo(() => {
    const t = term.trim().toLowerCase();
    return all
      .filter((p) => tab === 'all' || p.status === tab)
      .filter((p) => !cat || p.category === cat)
      .filter((p) => !col || p.collection === col)
      .filter((p) => !stock || p.stockStatus === stock)
      .filter((p) => !t || `${p.name} ${p.sku || ''} ${p.tags.join(' ')}`.toLowerCase().includes(t))
      .sort(SORTS[sort]);
  }, [all, tab, cat, col, stock, term, sort]);

  if (q.isError && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />;
  return (
    <div className="cc-page">
      <PageHead kicker="Catalog" title="Products" sub={q.data ? `${number(counts.active)} live in the store · ${number(all.reduce((s, p) => s + p.unitsSold, 0))} pieces sold in total` : ' '}>
        <Button variant="accent" icon={<Plus size={15} />} onClick={() => navigate('/admin/products/new')}>New product</Button>
      </PageHead>

      <div className="cc-toolbar">
        <FilterTabs label="Status" value={tab} onChange={setTab} tabs={[
          { value: 'all', label: 'All', count: counts.all }, { value: 'active', label: 'Active', count: counts.active },
          { value: 'draft', label: 'Draft', count: counts.draft }, { value: 'archived', label: 'Archived', count: counts.archived },
        ]} />
        <div className="cc-toolbar-row">
          <SearchBox value={term} onChange={setTerm} placeholder="Search name, SKU or tag" />
          <Select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
            <option value="">All categories</option>
            {(q.data?.categories || []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </Select>
          <Select value={col} onChange={(e) => setCol(e.target.value)} aria-label="Collection">
            <option value="">All collections</option>
            {(q.data?.collections || []).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </Select>
          <Select value={stock} onChange={(e) => setStock(e.target.value)} aria-label="Stock">
            <option value="">Any stock</option><option value="in">In stock</option><option value="low">Low stock</option><option value="out">Out of stock</option>
          </Select>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="new">Newest</option><option value="units">Best selling</option><option value="revenue">Revenue</option>
            <option value="price">Price</option><option value="stock">Lowest stock</option><option value="name">Name</option>
          </Select>
        </div>
      </div>

      <div className="cc-card cc-card--flush">
        <DataTable
          loading={q.isLoading}
          rows={rows}
          rowHref={(p) => `/admin/products/${p.id}`}
          onRow={(p) => navigate(`/admin/products/${p.id}`)}
          columns={[
            { key: 'name', label: 'Product', render: (p) => (
              <span className="cc-prod">
                <Img image={p.images[0]} ratio="4 / 5" sizes="44px" className="cc-prod-img" />
                <span className="cc-prod-text"><b>{p.name}</b><span className="meta">{p.sku || 'No SKU'}</span></span>
              </span>
            ) },
            { key: 'category', label: 'Category', render: (p) => <span className="muted">{titleCase(p.category || '—')}<span className="dim"> · {titleCase(p.collection || '—')}</span></span>, hideSm: true },
            { key: 'price', label: 'Price', num: true, render: (p) => <Price price={p.price} compareAt={p.compareAtPrice} /> },
            { key: 'stock', label: 'Inventory', render: (p) => <span className="cc-stock-cell"><span className="num">{p.stock}</span><StockBadge status={p.stockStatus} stock={p.stock} /></span> },
            { key: 'unitsSold', label: 'Sold', num: true, render: (p) => number(p.unitsSold) },
            { key: 'revenue', label: 'Revenue', num: true, render: (p) => money(Math.round(p.revenue)), hideSm: true },
            { key: 'status', label: 'Status', render: (p) => (
              <span className="cc-status-cell">
                <Badge tone={p.status === 'active' ? 'ok' : p.status === 'draft' ? 'warn' : 'default'} dot>{titleCase(p.status)}</Badge>
                {p.featured && <Star size={13} className="cc-star" aria-label="Featured" />}
              </span>
            ) },
          ]}
          empty={term || cat || col || stock || tab !== 'all' ? 'No products match these filters.' : 'No products yet. Create the first one.'}
        />
      </div>
    </div>
  );
}
