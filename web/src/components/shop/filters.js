import { colorFamily } from '../../state/catalog.js';

export const PRICE_BUCKETS = [
  { key: 'u60', label: 'Under €60', test: (p) => p < 60 },
  { key: '60-130', label: '€60 – €130', test: (p) => p >= 60 && p <= 130 },
  { key: '130-250', label: '€130 – €250', test: (p) => p > 130 && p <= 250 },
  { key: '250', label: 'Over €250', test: (p) => p > 250 },
];

export const SORTS = [
  { key: 'featured', label: 'Featured' },
  { key: 'new', label: 'Newest' },
  { key: 'best', label: 'Bestsellers' },
  { key: 'price-asc', label: 'Price, low to high' },
  { key: 'price-desc', label: 'Price, high to low' },
];

export const APPAREL_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
export const COLOR_FAMILIES = [
  { key: 'Black', hex: '#141416' },
  { key: 'Grey', hex: '#6f6d69' },
  { key: 'White', hex: '#e4ded2' },
  { key: 'Violet', hex: '#5b46a8' },
];

const list = (v) => (v ? v.split(',').filter(Boolean) : []);

export function readFilters(params, fixed = {}) {
  return {
    category: fixed.category ? [fixed.category] : list(params.get('category')),
    collection: fixed.collection ? [fixed.collection] : list(params.get('collection')),
    price: list(params.get('price')),
    size: list(params.get('size')),
    color: list(params.get('color')),
    inStock: params.get('stock') === '1',
    sale: params.get('sale') === '1',
    sort: params.get('sort') || 'featured',
  };
}

export function matches(p, f, skip) {
  if (skip !== 'category' && f.category.length && !f.category.includes(p.category)) return false;
  if (skip !== 'collection' && f.collection.length && !f.collection.includes(p.collection)) return false;
  if (skip !== 'price' && f.price.length && !f.price.some((k) => PRICE_BUCKETS.find((b) => b.key === k)?.test(p.price))) return false;
  if (skip !== 'size' && f.size.length && !f.size.some((s) => p.sizes.includes(s))) return false;
  if (skip !== 'color' && f.color.length && !p.colors.some((c) => f.color.includes(colorFamily(c.hex)))) return false;
  if (skip !== 'inStock' && f.inStock && p.stockStatus === 'out') return false;
  if (skip !== 'sale' && f.sale && !(p.compareAtPrice > p.price)) return false;
  return true;
}

export function sortProducts(list, sort) {
  const out = [...list];
  const by = {
    new: (a, b) => (b.releasedAt || '').localeCompare(a.releasedAt || '') || b.id - a.id,
    best: (a, b) => b.sold90 - a.sold90,
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    featured: (a, b) => (b.featured - a.featured) || ((b.stockStatus !== 'out') - (a.stockStatus !== 'out')) || b.sold90 - a.sold90,
  }[sort] || (() => 0);
  return out.sort(by);
}

export function activeCount(f, fixed = {}) {
  return (fixed.category ? 0 : f.category.length) + (fixed.collection ? 0 : f.collection.length)
    + f.price.length + f.size.length + f.color.length + (f.inStock ? 1 : 0) + (f.sale ? 1 : 0);
}
