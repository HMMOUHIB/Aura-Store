import { useCallback, useRef, useState } from 'react';
import { Link } from '../../lib/nav.jsx';
import { m, AnimatePresence } from 'motion/react';
import { ArrowLeft, ArrowRight, Plus } from 'lucide-react';
import { LOOKS } from '../../content/looks.js';
import { responsive } from '../../lib/media.js';
import { useCatalog } from '../../state/catalog.js';
import { useCart } from '../../state/cart.jsx';
import { useUI } from '../../state/ui.jsx';
import { Img } from '../ui/Img.jsx';
import { Price } from '../ui/index.jsx';
import { Reveal } from '../../motion/index.jsx';
import { cx } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';

/**
 * A runway of looks: the current one stands sharp in the middle, its neighbours recede
 * (smaller, darker) on either side; the rail lists the pieces it is wearing.
 */
export default function ShopTheLook() {
  const [i, setI] = useState(0);
  const { bySlug } = useCatalog();
  const cart = useCart();
  const ui = useUI();
  const drag = useRef(null);
  const n = LOOKS.length;
  const go = useCallback((d) => setI((x) => (x + d + n) % n), [n]);
  const look = LOOKS[i];
  const pieces = look.products.map((s) => bySlug.get(s)).filter(Boolean);

  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };

  return (
    <section className="section looks" aria-labelledby="looks-title" aria-roledescription="carousel">
      <div className="wrap looks-grid">
        <div className="looks-copy">
          <Reveal as="p" className="meta">Lookbook · Season 01</Reveal>
          <h2 id="looks-title" className="display looks-title">Shop<br />the look.</h2>
          <AnimatePresence mode="wait">
            <m.div key={look.id} className="looks-caption" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.4, ease: ease.out }}>
              <p className="meta num">Look {look.id} / {String(n).padStart(2, '0')}</p>
              <p className="h2">{look.title}</p>
              <p className="muted">{look.caption}</p>
            </m.div>
          </AnimatePresence>
          <div className="looks-controls">
            <button type="button" className="looks-arrow" onClick={() => go(-1)} aria-label="Previous look"><ArrowLeft size={18} /></button>
            <button type="button" className="looks-arrow" onClick={() => go(1)} aria-label="Next look"><ArrowRight size={18} /></button>
            <div className="looks-dots" role="tablist" aria-label="Choose a look">
              {LOOKS.map((l, k) => (
                <button key={l.id} type="button" role="tab" aria-selected={k === i} aria-label={`Look ${l.id}: ${l.title}`} className={cx('looks-dot', k === i && 'is-on')} onClick={() => setI(k)} />
              ))}
            </div>
          </div>
        </div>

        <div
          className="looks-stage"
          tabIndex={0}
          onKeyDown={onKey}
          aria-label={`Look ${look.id}: ${look.title}. Use the arrow keys to change look.`}
          onPointerDown={(e) => { drag.current = e.clientX; }}
          onPointerUp={(e) => {
            if (drag.current == null) return;
            const dx = e.clientX - drag.current;
            drag.current = null;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          }}
        >
          {LOOKS.map((l, k) => {
            let off = k - i;
            if (off > n / 2) off -= n;
            if (off < -n / 2) off += n;
            const visible = Math.abs(off) <= 1;
            return (
              <m.figure
                key={l.id}
                className="looks-figure"
                aria-hidden={off !== 0}
                initial={false}
                animate={{
                  x: `${off * 62}%`,
                  scale: off === 0 ? 1 : 0.62,
                  opacity: off === 0 ? 1 : visible ? 0.28 : 0,
                  filter: off === 0 ? 'brightness(1)' : 'brightness(0.55)',
                  zIndex: off === 0 ? 2 : 1,
                }}
                transition={{ duration: 0.9, ease: ease.inOut }}
                onClick={() => off !== 0 && setI(k)}
              >
                <Img image={responsive(l.image, l.alt)} ratio="4 / 5" sizes="(min-width: 1024px) 34vw, 80vw" fit="contain" />
              </m.figure>
            );
          })}
          <span className="looks-floor" aria-hidden="true" />
        </div>

        <div className="looks-rail">
          <p className="meta">In this look</p>
          <AnimatePresence mode="wait">
            <m.ul key={look.id} initial="hidden" animate="show" exit="hidden" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}>
              {pieces.map((p) => (
                <m.li key={p.id} className="looks-piece" variants={{ hidden: { opacity: 0, x: 16 }, show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: ease.out } } }}>
                  <Link to={`/product/${p.slug}`} className="looks-piece-img"><Img image={p.images[0]} ratio="4 / 5" sizes="72px" /></Link>
                  <div className="looks-piece-text">
                    <Link to={`/product/${p.slug}`} className="looks-piece-name">{p.name}</Link>
                    <Price price={p.price} compareAt={p.compareAtPrice} className="body-sm" />
                  </div>
                  {p.stockStatus === 'out' ? (
                    <span className="meta dim">Sold out</span>
                  ) : p.sizes.length > 1 ? (
                    <Link to={`/product/${p.slug}`} className="chip" aria-label={`Choose a size for ${p.name}`}>Sizes</Link>
                  ) : (
                    <button
                      type="button"
                      className="chip"
                      aria-label={`Add ${p.name}`}
                      onClick={() => {
                        cart.add(p, { size: p.sizes[0], color: p.colors[0]?.name });
                        ui.toast({ title: 'Added to your bag', message: p.name, image: p.images[0], action: { label: 'View bag', onClick: ui.openCart } });
                      }}
                    >
                      <Plus size={13} /> Add
                    </button>
                  )}
                </m.li>
              ))}
            </m.ul>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
