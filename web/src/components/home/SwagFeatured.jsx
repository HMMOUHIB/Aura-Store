import { useRef } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, markShared } from '../../lib/nav.jsx';
import { useCatalog } from '../../state/catalog.js';
import { asset } from '../../lib/env.js';
import { moneyExact, cx } from '../../lib/format.js';
import { Reveal } from '../../motion/index.jsx';

/**
 * A horizontal row of grey product tiles with the piece floating in the middle.
 * Defaults to "Featured" (everything, featured pieces first); `filter` narrows it to a category or drop.
 */
export default function SwagFeatured({ title = 'Featured', filter, to = '/shop', id = 'featured' }) {
  const { products, collection, categories, isLoading } = useCatalog();
  const track = useRef(null);
  if (isLoading) return <div className="sw-feat" aria-hidden="true" />;
  const list = [...products].filter((p) => p.cutout && (!filter || filter(p))).sort((a, b) => Number(b.featured) - Number(a.featured));
  if (!list.length) return null;
  const catName = Object.fromEntries(categories.map((c) => [c.slug, c.name]));
  const nudge = (dir) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.8, 900), behavior: 'smooth' });
  };

  return (
    <section className="sw-feat" aria-labelledby={`sw-${id}`}>
      <div className="wrap sw-feat-head">
        <Reveal as="h2" id={`sw-${id}`} className="sw-feat-title">{title}</Reveal>
        <div className="sw-feat-tools">
          <Link to={to} className="link-arrow">View all <ArrowRight size={14} /></Link>
          <button type="button" className="sw-nav-btn" onClick={() => nudge(-1)} aria-label="Previous pieces"><ArrowLeft size={16} /></button>
          <button type="button" className="sw-nav-btn" onClick={() => nudge(1)} aria-label="More pieces"><ArrowRight size={16} /></button>
        </div>
      </div>
      <ul className="sw-feat-track" ref={track}>
        {list.map((p, i) => (
          <li key={p.id} className="sw-card">
            <Reveal delay={Math.min(i, 5) * 0.06}>
              <Link to={`/product/${p.slug}`} state={{ shared: true }} className="sw-card-link" onClick={(e) => markShared(e.currentTarget.querySelector('.sw-tile'))}>
                <span className="sw-tile">
                  <img className={cx('sw-tile-cut', p.cutout.fit === 'fill' && 'is-fill')} src={asset(p.cutout.src)} alt={p.name} loading="lazy" decoding="async" />
                  <img className="sw-tile-photo" src={asset(p.images[0].src)} alt="" loading="lazy" decoding="async" />
                </span>
                <span className="sw-card-name">{p.name}</span>
                <span className="sw-card-sub">{catName[p.category] || p.category} · {collection[p.collection]?.name}</span>
                <span className="sw-card-price">Price : {moneyExact(p.price)}</span>
              </Link>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
