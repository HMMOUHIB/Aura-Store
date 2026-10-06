import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { m, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, X, Maximize2, Play } from 'lucide-react';
import { Img } from '../ui/Img.jsx';
import { LazyVideo } from '../ui/LazyVideo.jsx';
import { useFocusTrap, useScrollLock, useIsDesktop } from '../../hooks/index.js';
import { asset, assetSrcSet } from '../../lib/env.js';
import { cx } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';

function Lightbox({ images, start, onClose }) {
  const ref = useRef(null);
  const [i, setI] = useState(start);
  useFocusTrap(ref, true, onClose);
  useScrollLock(true);
  const n = images.length;
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') setI((x) => (x + 1) % n);
      if (e.key === 'ArrowLeft') setI((x) => (x - 1 + n) % n);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [n]);
  const img = images[i];
  return createPortal(
    <m.div ref={ref} className="lightbox" role="dialog" aria-modal="true" aria-label="Image viewer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <button type="button" className="icon-btn lightbox-close" onClick={onClose} aria-label="Close viewer" data-autofocus><X size={20} /></button>
      <AnimatePresence mode="wait">
        <m.img
          key={img.src}
          src={asset(img.src)}
          srcSet={assetSrcSet(img.srcSet)}
          sizes="100vw"
          alt={img.alt}
          className="lightbox-img"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: ease.out }}
        />
      </AnimatePresence>
      {n > 1 && (
        <>
          <button type="button" className="lightbox-nav lightbox-nav--prev" onClick={() => setI((i - 1 + n) % n)} aria-label="Previous image"><ChevronLeft size={22} /></button>
          <button type="button" className="lightbox-nav lightbox-nav--next" onClick={() => setI((i + 1) % n)} aria-label="Next image"><ChevronRight size={22} /></button>
          <p className="lightbox-count meta num">{i + 1} / {n}</p>
        </>
      )}
    </m.div>,
    document.body,
  );
}

/**
 * Desktop: an editorial stack (one tall frame, then pairs) that scrolls beside the sticky details.
 * Phones: a swipeable strip with a position counter. Any image opens the full-screen viewer.
 */
export default function Gallery({ product, shared }) {
  const desktop = useIsDesktop();
  const [open, setOpen] = useState(null);
  const [pos, setPos] = useState(0);
  const strip = useRef(null);
  // the piece on its grey tile leads, then the photographs (a close-up portrait is already the first photograph)
  const images = product.cutout && product.cutout.fit !== 'fill' ? [{ ...product.cutout, tile: true }, ...product.images] : product.images;
  const slides = [...images.map((img) => ({ type: 'image', img })), ...(product.video ? [{ type: 'video' }] : [])];

  const onScroll = () => {
    const el = strip.current;
    if (!el) return;
    setPos(Math.round(el.scrollLeft / el.clientWidth));
  };

  // the first image is the landing spot of the card → product transition (same view-transition-name),
  // so it appears in place instead of wiping in when the visitor arrives from a card
  const frame = (s, k, cls, sizes) => (
    <m.div
      key={k}
      className={cx('gallery-frame', cls)}
      style={k === 0 ? { viewTransitionName: 'product-media' } : undefined}
      initial={k === 0 && shared ? false : { clipPath: 'inset(0 0 100% 0)' }}
      animate={{ clipPath: 'inset(0 0 0% 0)' }}
      transition={{ duration: 0.9, ease: ease.inOut, delay: 0.08 + k * 0.08 }}
    >
      {s.type === 'video' ? (
        <>
          <LazyVideo video={product.video} label={`${product.name} in motion`} />
          <span className="gallery-tag meta"><Play size={11} /> Film</span>
        </>
      ) : (
        <button type="button" className="gallery-zoom" onClick={() => setOpen(k)} aria-label={`Enlarge: ${s.img.alt}`}>
          {s.img.tile ? <span className="piece-tile" style={{ aspectRatio: '4 / 5' }}><img src={asset(s.img.src)} alt={s.img.alt} decoding="async" /></span>
            : <Img image={s.img} ratio="4 / 5" sizes={sizes} priority={k === 0} />}
          <span className="gallery-zoom-hint" aria-hidden="true"><Maximize2 size={15} /></span>
        </button>
      )}
    </m.div>
  );

  return (
    <div className="gallery">
      {desktop ? (
        <div className="gallery-stack">
          {slides.map((s, k) => frame(s, k, k === 0 ? 'gallery-frame--lead' : 'gallery-frame--half', k === 0 ? '(min-width: 1024px) 56vw, 100vw' : '(min-width: 1024px) 28vw, 50vw'))}
        </div>
      ) : (
        <>
          <div className="gallery-strip" ref={strip} onScroll={onScroll} aria-roledescription="carousel" aria-label={`${product.name} images`}>
            {slides.map((s, k) => <div key={k} className="gallery-slide">{frame(s, k, '', '100vw')}</div>)}
          </div>
          {slides.length > 1 && (
            <div className="gallery-pager" aria-hidden="true">
              {slides.map((_, k) => <span key={k} className={cx('gallery-pip', k === pos && 'is-on')} />)}
              <span className="meta num gallery-pos">{pos + 1}/{slides.length}</span>
            </div>
          )}
        </>
      )}
      <AnimatePresence>{open !== null && <Lightbox images={images} start={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </div>
  );
}
