import { memo, useState } from 'react';
import { Link, useNavigate, markShared } from '../../lib/nav.jsx';
import { m } from 'motion/react';
import { Heart, Plus } from 'lucide-react';
import { Img } from '../ui/Img.jsx';
import { Price } from '../ui/index.jsx';
import { useCart } from '../../state/cart.jsx';
import { useWishlist } from '../../state/wishlist.jsx';
import { useCatalog } from '../../state/catalog.js';
import { useUI } from '../../state/ui.jsx';
import { cx } from '../../lib/format.js';
import { asset } from '../../lib/env.js';
import { ease } from '../../motion/tokens.js';

export function productBadge(p) {
  if (p.stockStatus === 'out') return { label: 'Sold out', tone: 'muted' };
  if (p.compareAtPrice && p.compareAtPrice > p.price) return { label: `−${Math.round((1 - p.price / p.compareAtPrice) * 100)}%`, tone: 'sale' };
  if (p.isNew) return { label: 'New', tone: 'accent' };
  if (p.badge) return { label: p.badge, tone: 'default' };
  if (p.isBestseller) return { label: 'Bestseller', tone: 'default' };
  return null;
}

function ProductCardBase({ product: p, sizes = '(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw', priority, className, ratio = '4 / 5' }) {
  const cart = useCart();
  const wish = useWishlist();
  const ui = useUI();
  const navigate = useNavigate();
  const { collection } = useCatalog();
  const [picked, setPicked] = useState(false);
  const saved = wish.has(p.id);
  const badge = productBadge(p);
  const alt = p.images[1];
  const oneSize = p.sizes.length <= 1;
  const soldOut = p.stockStatus === 'out';

  const quickAdd = (size) => {
    cart.add(p, { size: size || p.sizes[0], color: p.colors[0]?.name, qty: 1 });
    setPicked(true);
    setTimeout(() => setPicked(false), 1400);
    ui.toast({
      title: 'Added to your bag',
      message: `${p.name}${size && !oneSize ? ` · ${size}` : ''}`,
      image: p.images[0],
      action: { label: 'View bag', onClick: ui.openCart },
    });
  };

  const toggleWish = () => {
    const now = wish.toggle(p.id);
    ui.toast({ title: now ? 'Saved' : 'Removed from saved', message: p.name, duration: 2400, action: now ? { label: 'View saved', onClick: () => navigate('/wishlist') } : undefined });
  };

  return (
    <article className={cx('pcard', soldOut && 'is-soldout', className)}>
      <div className="pcard-media">
        <Link to={`/product/${p.slug}`} state={{ shared: true }} className="pcard-link" aria-label={p.name} tabIndex={-1} onClick={(e) => markShared(e.currentTarget)}>
          {p.cutout ? (
            <>
              {/* the piece floating on a grey tile; the photograph shows on hover */}
              <span className="pcard-tile" style={{ aspectRatio: ratio }}>
                <img className={cx('pcard-cut', p.cutout.fit === 'fill' && 'is-fill')} src={asset(p.cutout.src)} alt={p.name} loading={priority ? 'eager' : 'lazy'} decoding="async" />
              </span>
              <Img image={p.images[0]} ratio={ratio} sizes={sizes} className="pcard-img pcard-img--alt" alt="" />
            </>
          ) : (
            <>
              <Img image={p.images[0]} ratio={ratio} sizes={sizes} priority={priority} className="pcard-img pcard-img--main" />
              {alt && <Img image={alt} ratio={ratio} sizes={sizes} className="pcard-img pcard-img--alt" alt="" />}
            </>
          )}
        </Link>
        {badge && <span className={cx('pcard-badge', `pcard-badge--${badge.tone}`)}>{badge.label}</span>}
        <button type="button" className={cx('pcard-wish', saved && 'is-on')} aria-pressed={saved} aria-label={saved ? `Remove ${p.name} from saved` : `Save ${p.name}`} onClick={toggleWish}>
          <Heart size={16} strokeWidth={1.6} fill={saved ? 'currentColor' : 'none'} />
        </button>
        {!soldOut && (
          <div className="pcard-quick" aria-label={`Quick add ${p.name}`}>
            {picked ? (
              <m.span className="pcard-quick-done meta" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ ease: ease.out }}>Added</m.span>
            ) : oneSize ? (
              <button type="button" className="pcard-quick-one meta" onClick={() => quickAdd(p.sizes[0])}><Plus size={13} /> Quick add</button>
            ) : (
              <>
                <span className="meta pcard-quick-label">Quick add</span>
                <span className="pcard-sizes">
                  {p.sizes.map((s) => (
                    <button key={s} type="button" className="pcard-size" onClick={() => quickAdd(s)} aria-label={`Add ${p.name} in ${s}`}>{s}</button>
                  ))}
                </span>
              </>
            )}
          </div>
        )}
      </div>
      <div className="pcard-info">
        <div className="pcard-row">
          <h3 className="pcard-name"><Link to={`/product/${p.slug}`} state={{ shared: true }} onClick={(e) => markShared(e.currentTarget.closest('.pcard')?.querySelector('.pcard-link'))}>{p.name}</Link></h3>
          <Price price={p.price} compareAt={p.compareAtPrice} className="pcard-price" />
        </div>
        <div className="pcard-row pcard-row--sub">
          <span className="meta pcard-meta">{collection[p.collection]?.name || p.category}</span>
          {p.colors.length > 1 ? (
            <span className="pcard-swatches" aria-label={`${p.colors.length} colours`}>
              {p.colors.slice(0, 4).map((c) => <span key={c.name} className="swatch-dot" style={{ background: c.hex }} title={c.name} />)}
            </span>
          ) : p.stockStatus === 'low' ? (
            <span className="meta pcard-low">Only {p.stock} left</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export const ProductCard = memo(ProductCardBase);

export function ProductCardSkeleton() {
  return (
    <div className="pcard pcard--skeleton" aria-hidden="true">
      <span className="skeleton" style={{ aspectRatio: '4 / 5', display: 'block' }} />
      <span className="skeleton skeleton-line" style={{ width: '62%' }} />
      <span className="skeleton skeleton-line" style={{ width: '34%' }} />
    </div>
  );
}
