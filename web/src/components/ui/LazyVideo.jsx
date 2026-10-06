import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { asset } from '../../lib/env.js';
import { cx } from '../../lib/format.js';

/*
 * Video policy
 * - Nothing is downloaded until the video is near the viewport (poster image first).
 * - Phones get the lighter "-m" encode; data-saver and reduced-motion users keep the poster.
 * - Of all videos on screen, only the most visible one plays; the rest pause.
 */
const registry = new Map(); // element -> visible ratio
let rafId = 0;
function arbitrate() {
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(() => {
    let best = null;
    let bestRatio = 0.35; // must be at least a third on screen to play
    for (const [el, ratio] of registry) if (ratio > bestRatio) { best = el; bestRatio = ratio; }
    for (const el of registry.keys()) {
      if (el === best) { if (el.paused) el.play().catch(() => {}); }
      else if (!el.paused) el.pause();
    }
  });
}

const saveData = () => typeof navigator !== 'undefined' && navigator.connection?.saveData;

export function LazyVideo({ video, className, label, fit = 'cover', poster }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const still = reduce || saveData() || failed || !video;
  const posterSrc = asset(poster || video?.poster);

  useEffect(() => {
    const el = ref.current;
    if (still || !el) return;
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setLoad(true); near.disconnect(); } }, { rootMargin: '300px' });
    near.observe(el);
    const vis = new IntersectionObserver(([e]) => { registry.set(el, e.intersectionRatio); arbitrate(); }, { threshold: [0, 0.2, 0.35, 0.5, 0.75, 1] });
    vis.observe(el);
    return () => { near.disconnect(); vis.disconnect(); registry.delete(el); el.pause?.(); arbitrate(); };
  }, [still]);

  // <source> children added after mount are only picked up after load()
  useEffect(() => { if (load && ref.current) ref.current.load(); }, [load]);

  if (still) {
    return (
      <span className={cx('video', `video--${fit}`, className)}>
        {posterSrc && <img src={posterSrc} alt={label || ''} loading="lazy" decoding="async" />}
      </span>
    );
  }

  const phone = typeof window !== 'undefined' && window.innerWidth < 768;
  return (
    <span className={cx('video', `video--${fit}`, ready && 'is-ready', className)}>
      {posterSrc && <img className="video-poster" src={posterSrc} alt="" loading="lazy" decoding="async" aria-hidden="true" />}
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        poster={posterSrc || undefined}
        aria-label={label}
        onLoadedData={() => { setReady(true); arbitrate(); }}
        onError={() => setFailed(true)}
      >
        {load && (phone && video.mobile
          ? <source src={asset(video.mobile)} type="video/mp4" onError={() => setFailed(true)} />
          : <>
              <source src={asset(video.webm)} type="video/webm" />
              <source src={asset(video.mp4)} type="video/mp4" onError={() => setFailed(true)} />
            </>)}
      </video>
    </span>
  );
}
