import { useRef } from 'react';
import { m, useScroll, useTransform, useReducedMotion } from 'motion/react';
import { Link } from '../../lib/nav.jsx';
import { useCatalog } from '../../state/catalog.js';
import { asset } from '../../lib/env.js';
import { money } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';

const SCENE = 'public/images/swag/';
const TITLE = 'RESTLESS AURA';
const WORD = 'ETERNAL';

/**
 * The home hero, built like a single collage frame: a wide silver title, a row of pieces that
 * drifts sideways forever, and an angel rising out of the peaks behind a red word.
 * The page scrolls normally. While it does, the red word sinks away and the two clouds rise
 * and drift in to the angel's shoulders, the way the reference site behaves.
 */
export default function SwagHero() {
  const { products, collections } = useCatalog();
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end start'] });

  const cloudLX = useTransform(p, [0, 0.5], ['0vw', '7vw']);
  const cloudLY = useTransform(p, [0, 0.5], ['0vh', '-9vh']);
  const cloudRX = useTransform(p, [0, 0.5], ['0vw', '-8vw']);
  const cloudRY = useTransform(p, [0, 0.5], ['0vh', '-11vh']);
  const wordO = useTransform(p, [0, 0.28], [1, 0]);
  const wordY = useTransform(p, [0, 0.28], [0, 60]);
  const angelY = useTransform(p, [0, 1], [0, 40]);

  const drop = collections[0];
  const row = products.filter((x) => x.garment); // the clothes alone, no body and no background
  const loop = row.length ? [...row, ...row] : [];
  const mv = (style) => (reduce ? undefined : style); // reduced motion: everything stays put

  return (
    <section ref={ref} className="sw-hero" aria-labelledby="sw-title">
      <m.div className="sw-frame" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, ease: ease.out }}>
        <div className="sw-bg" aria-hidden="true" />

        <div className="sw-head">
          <h1 id="sw-title" className="sw-title">{TITLE}</h1>
          <Link to={drop ? `/collections/${drop.slug}` : '/shop'} className="sw-pill">New Arrival</Link>
        </div>

        <div className="sw-row">
          <ul className="sw-track" aria-label="New pieces">
            {loop.map((x, i) => (
              <li key={`${x.id}-${i}`} className="sw-piece" aria-hidden={i >= row.length || undefined}>
                <Link to={`/product/${x.slug}`} tabIndex={i >= row.length ? -1 : undefined} aria-label={`${x.name}, ${money(x.price)}`}>
                  <img src={asset(x.garment.src)} alt="" loading={i < 10 ? 'eager' : 'lazy'} decoding="async" draggable="false" />
                  <span className="sw-piece-tag"><b>{x.name}</b>{money(x.price)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="sw-scene" aria-hidden="true">
          <m.p className="sw-word" style={mv({ y: wordY, opacity: wordO })}>{WORD}</m.p>
          {/* the far ridge stands behind the angel; the near peaks frame her at the edges */}
          <div className="sw-ridge"><img className="sw-mtn sw-mtn--back" src={asset(`${SCENE}mountain-b-band.webp`)} alt="" /></div>
          <m.div className="sw-angel" style={mv({ y: angelY })}><img src={asset(`${SCENE}angel.webp`)} alt="" /></m.div>
          <div className="sw-mountains">
            <img className="sw-mtn sw-mtn--left" src={asset(`${SCENE}mountain-a-band.webp`)} alt="" />
            <img className="sw-mtn sw-mtn--right" src={asset(`${SCENE}mountain-a-band.webp`)} alt="" />
          </div>
          <m.div className="sw-cloud sw-cloud--left" style={mv({ x: cloudLX, y: cloudLY })}><img src={asset(`${SCENE}cloud-a.webp`)} alt="" /></m.div>
          <m.div className="sw-cloud sw-cloud--right" style={mv({ x: cloudRX, y: cloudRY })}><img src={asset(`${SCENE}cloud-b.webp`)} alt="" /></m.div>
          <div className="sw-floor" />
        </div>
      </m.div>
    </section>
  );
}
