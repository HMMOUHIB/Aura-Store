import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { Link } from '../lib/nav.jsx';
import { useQuery } from '@tanstack/react-query';
import { m, AnimatePresence, useInView, useAnimationControls } from 'motion/react';
import { Heart, Truck, Wallet, RotateCcw, Ruler, ArrowRight } from 'lucide-react';
import { get } from '../lib/api.js';
import { useCatalog } from '../state/catalog.js';
import { useCart } from '../state/cart.jsx';
import { useWishlist } from '../state/wishlist.jsx';
import { useUI } from '../state/ui.jsx';
import { useSession } from '../state/session.jsx';
import { useTitle } from '../hooks/index.js';
import { track } from '../lib/track.js';
import { money, cx, dateShort } from '../lib/format.js';
import Gallery from '../components/product/Gallery.jsx';
import Reviews from '../components/product/Reviews.jsx';
import SizeGuide from '../components/product/SizeGuide.jsx';
import { ProductCard } from '../components/product/ProductCard.jsx';
import { QtyStepper } from '../components/cart/CartDrawer.jsx';
import { Accordion, Button, Price, Stars, Badge, ErrorState, Skeleton } from '../components/ui/index.jsx';
import { Img } from '../components/ui/Img.jsx';
import { Reveal } from '../motion/index.jsx';
import { ease } from '../motion/tokens.js';
import NotFound from './NotFound.jsx';
import { PieceImg } from '../components/product/PieceImg.jsx';

function PdpSkeleton() {
  return (
    <div className="wrap pdp" aria-busy="true">
      <div className="pdp-gallery"><Skeleton ratio="4 / 5" /></div>
      <div className="pdp-info"><Skeleton style={{ height: 14, width: '30%' }} /><Skeleton style={{ height: 48, width: '80%', marginTop: 18 }} /><Skeleton style={{ height: 20, width: '25%', marginTop: 18 }} /><Skeleton style={{ height: 120, marginTop: 28 }} /></div>
    </div>
  );
}

export default function Product() {
  const { slug } = useParams();
  const catalog = useCatalog();
  const cached = catalog.bySlug.get(slug);
  const detail = useQuery({ queryKey: ['product', slug], queryFn: () => get(`catalog.php?action=product&slug=${encodeURIComponent(slug)}`), staleTime: 60_000 });
  const product = detail.data?.product || cached;
  useTitle(product?.name || 'Product');
  useEffect(() => { track('product_view'); }, [slug]);

  if (!product) {
    if (detail.isError && detail.error?.status === 404) return <NotFound title="This piece isn’t here" text="It may have been renamed or retired. The rest of the collection is one click away." />;
    if (detail.isError) return <div className="wrap section"><ErrorState error={detail.error} onRetry={detail.refetch} /></div>;
    return <PdpSkeleton />;
  }
  return <ProductView key={product.id} product={product} detail={detail.data} detailLoading={detail.isLoading} />;
}

function ProductView({ product: p, detail, detailLoading }) {
  const location = useLocation();
  const catalog = useCatalog();
  const cart = useCart();
  const wish = useWishlist();
  const ui = useUI();
  const { settings } = useSession();
  const [color, setColor] = useState(p.colors[0]?.name);
  const [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : null);
  const [qty, setQty] = useState(1);
  const [needSize, setNeedSize] = useState(false);
  const [guide, setGuide] = useState(false);
  const sizes = useAnimationControls();
  const buyRef = useRef(null);
  const buyVisible = useInView(buyRef, { margin: '0px 0px -40px 0px' });
  const col = catalog.collection[p.collection];
  const cat = catalog.category[p.category];
  const soldOut = p.stockStatus === 'out';
  const saved = wish.has(p.id);

  const related = useMemo(() => catalog.products.filter((x) => x.id !== p.id && x.collection === p.collection).slice(0, 4), [catalog.products, p]);
  const similar = useMemo(() => catalog.products.filter((x) => x.id !== p.id && x.category === p.category && x.collection !== p.collection).slice(0, 4), [catalog.products, p]);

  const add = () => {
    if (!size) {
      setNeedSize(true);
      sizes.start({ x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.4 } });
      return;
    }
    cart.add(p, { size, color, qty });
    ui.openCart();
  };

  const fitFeedback = detail?.fitFeedback;
  const fitHint = (() => {
    if (!fitFeedback) return null;
    const t = fitFeedback.small + fitFeedback.true + fitFeedback.large;
    if (t < 3) return null;
    const large = fitFeedback.large / t;
    const small = fitFeedback.small / t;
    if (large > 0.4) return `${Math.round(large * 100)}% of reviewers say it runs large.`;
    if (small > 0.35) return `${Math.round(small * 100)}% of reviewers say it runs small.`;
    return `${Math.round((fitFeedback.true / t) * 100)}% of reviewers say it’s true to size.`;
  })();

  return (
    <div className="pdp-page" style={col ? { '--c-accent': col.accent } : undefined}>
      <div className="wrap pdp">
        <div className="pdp-gallery"><Gallery product={p} shared={!!location.state?.shared} /></div>

        <div className="pdp-info">
          <div className="pdp-sticky">
            <nav className="crumbs meta" aria-label="Breadcrumb">
              <Link to="/shop">Shop</Link><span aria-hidden="true">/</span>
              {cat && <><Link to={`/shop/${cat.slug}`}>{cat.name}</Link><span aria-hidden="true">/</span></>}
              <span aria-current="page" className="truncate">{p.name}</span>
            </nav>

            <m.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: ease.out, delay: 0.1 }}>
              {col && (
                <Link to={`/collections/${col.slug}`} className="pdp-collection meta">
                  <span className="mega-dot" style={{ background: col.accent }} aria-hidden="true" /> {col.name} · {col.number}
                </Link>
              )}
              <h1 className="h1 pdp-title">{p.name}</h1>
              <div className="pdp-price-row">
                <Price price={p.price} compareAt={p.compareAtPrice} size="lg" />
                {p.isNew && <Badge tone="accent">New</Badge>}
                {p.badge && <Badge>{p.badge}</Badge>}
              </div>
              {p.reviewCount > 0 && (
                <a href="#reviews" className="pdp-rating" onClick={(e) => { e.preventDefault(); document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' }); }}>
                  <Stars value={p.rating} /> <span className="body-sm muted">{p.rating.toFixed(1)} · {p.reviewCount} {p.reviewCount === 1 ? 'review' : 'reviews'}</span>
                </a>
              )}
              <p className="pdp-short">{p.shortDescription}</p>
            </m.div>

            {p.colors.length > 0 && (
              <fieldset className="pdp-opt">
                <legend className="pdp-opt-label"><span className="meta">Colour</span> <span className="body-sm">{color}</span></legend>
                <div className="pdp-swatches">
                  {p.colors.map((c) => (
                    <button key={c.name} type="button" className={cx('pdp-swatch', color === c.name && 'is-on')} aria-pressed={color === c.name} aria-label={c.name} title={c.name} onClick={() => setColor(c.name)}>
                      <span style={{ background: c.hex }} />
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {p.sizes.length > 1 && (
              <fieldset className="pdp-opt">
                <legend className="pdp-opt-label spread" style={{ width: '100%' }}>
                  <span><span className="meta">Size</span> <span className="body-sm">{size || 'Choose one'}</span></span>
                  <button type="button" className="link-btn body-sm" onClick={() => setGuide(true)}><Ruler size={14} /> Size guide</button>
                </legend>
                <m.div className="pdp-sizes" animate={sizes}>
                  {p.sizes.map((s) => (
                    <button key={s} type="button" className={cx('pdp-size', size === s && 'is-on')} aria-pressed={size === s} disabled={soldOut} onClick={() => { setSize(s); setNeedSize(false); }}>{s}</button>
                  ))}
                </m.div>
                <AnimatePresence>
                  {needSize && <m.p className="field-error" role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>Choose a size to add it to your bag.</m.p>}
                </AnimatePresence>
                {p.fit && <p className="body-sm muted pdp-fit">{p.fit} {fitHint && <span className="dim">{fitHint}</span>}</p>}
              </fieldset>
            )}

            <p className={cx('pdp-stock body-sm', `is-${p.stockStatus}`)}>
              <span className="pdp-stock-dot" aria-hidden="true" />
              {soldOut ? 'Sold out for now. Save it to hear when it’s back.' : p.stockStatus === 'low' ? `Only ${p.stock} left. Ships in 1–2 working days.` : 'In stock. Ships in 1–2 working days.'}
            </p>

            <div className="pdp-buy" ref={buyRef}>
              {!soldOut && <QtyStepper value={qty} onChange={setQty} max={Math.min(10, p.stock)} />}
              <Button variant="accent" size="lg" className="grow" onClick={add} disabled={soldOut}>
                {soldOut ? 'Sold out' : `Add to bag · ${money(p.price * qty)}`}
              </Button>
              <button type="button" className={cx('pdp-wish', saved && 'is-on')} aria-pressed={saved} aria-label={saved ? 'Remove from saved' : 'Save this piece'}
                onClick={() => { const now = wish.toggle(p.id); ui.toast({ title: now ? 'Saved' : 'Removed from saved', message: p.name, duration: 2200 }); }}>
                <Heart size={18} strokeWidth={1.6} fill={saved ? 'currentColor' : 'none'} />
              </button>
            </div>

            <ul className="pdp-perks body-sm">
              <li><Truck size={16} strokeWidth={1.5} /> {p.price >= settings.freeShippingThreshold ? 'Ships free.' : `Free shipping over ${money(settings.freeShippingThreshold)}, otherwise ${money(settings.shippingFee)}.`}</li>
              <li><Wallet size={16} strokeWidth={1.5} /> Pay on delivery, in cash or by card at the door.</li>
              <li><RotateCcw size={16} strokeWidth={1.5} /> Free returns within 30 days.</li>
            </ul>

            <Accordion
              defaultOpen={0}
              items={[
                { title: 'Details', content: <><p style={{ marginBottom: 12 }}>{p.description}</p><ul>{p.details.map((d) => <li key={d}>{d}</li>)}</ul></> },
                { title: 'Material & care', content: <><p style={{ marginBottom: 12 }}>{p.material}</p><ul>{p.care.map((d) => <li key={d}>{d}</li>)}</ul></> },
                ...(p.fit ? [{ title: 'Fit', content: <><p>{p.fit}</p>{fitHint && <p style={{ marginTop: 8 }}>{fitHint}</p>}<button type="button" className="link-btn" style={{ marginTop: 10 }} onClick={() => setGuide(true)}>Open the size guide</button></> }] : []),
                { title: 'Shipping & returns', content: <p>Orders leave the studio within one to two working days and arrive in two to five across Europe, three to seven in North Africa. Returns are free within 30 days of delivery: write to {settings.storeEmail} with your order number and we arrange the pickup. <Link to="/help#returns" className="link-btn">Read the policy</Link></p> },
              ]}
            />
            <p className="meta dim pdp-sku">SKU {p.sku} · Released {dateShort(p.releasedAt)}</p>
          </div>
        </div>
      </div>

      <section className="section-sm pdp-story">
        <div className="wrap pdp-story-grid">
          <Reveal className="pdp-story-quote">
            <p className="meta">{col ? `${col.name} · ${col.tagline}` : 'The piece'}</p>
            <blockquote className="h1 balance">“{p.description.split('. ')[0]}.”</blockquote>
          </Reveal>
          {col && (
            <Reveal className="pdp-story-col" delay={0.15}>
              <Link to={`/collections/${col.slug}`} className="pdp-story-link">
                <Img image={col.cover} ratio="16 / 10" sizes="(min-width: 1024px) 40vw, 100vw" />
                <span className="spread"><span className="h3">Explore {col.name}</span><ArrowRight size={18} /></span>
                <span className="body-sm muted">{col.description}</span>
              </Link>
            </Reveal>
          )}
        </div>
      </section>

      <div className="wrap section-sm"><Reviews product={p} detail={detail} loading={detailLoading} /></div>

      {related.length > 0 && (
        <section className="wrap section-sm" aria-labelledby="related-title">
          <div className="section-head section-head--row"><h2 id="related-title" className="h2">From the same collection</h2>{col && <Link to={`/collections/${col.slug}`} className="link-arrow">All of {col.name} <ArrowRight size={15} /></Link>}</div>
          <div className="grid-4">{related.map((x) => <ProductCard key={x.id} product={x} />)}</div>
        </section>
      )}
      {similar.length > 0 && (
        <section className="wrap section-sm" aria-labelledby="similar-title">
          <div className="section-head section-head--row"><h2 id="similar-title" className="h2">You may also like</h2>{cat && <Link to={`/shop/${cat.slug}`} className="link-arrow">All {cat.name.toLowerCase()} <ArrowRight size={15} /></Link>}</div>
          <div className="grid-4">{similar.map((x) => <ProductCard key={x.id} product={x} />)}</div>
        </section>
      )}

      <AnimatePresence>
        {!buyVisible && !soldOut && (
          <m.div className="pdp-bar" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.35, ease: ease.out }}>
            <PieceImg product={p} ratio="4 / 5" sizes="44px" className="pdp-bar-img" />
            <div className="grow pdp-bar-text"><p className="truncate pdp-bar-name">{p.name}</p><p className="body-sm muted num">{money(p.price)}{size ? ` · ${size}` : ''}</p></div>
            <Button variant="accent" onClick={() => { if (!size) { buyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); setNeedSize(true); } else add(); }}>
              {size ? 'Add to bag' : 'Choose size'}
            </Button>
          </m.div>
        )}
      </AnimatePresence>

      <SizeGuide open={guide} onClose={() => setGuide(false)} category={p.category} fit={p.fit} selected={size} />
    </div>
  );
}
