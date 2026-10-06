import { useRef } from 'react';
import { m, useScroll, useTransform, useReducedMotion } from 'motion/react';
import { ArrowUp, ArrowUpRight, Sparkles, Truck, HandCoins, RotateCcw, Globe2 } from 'lucide-react';
import { Link } from '../../lib/nav.jsx';
import { useCatalog } from '../../state/catalog.js';
import { useSession } from '../../state/session.jsx';
import { openAssistant } from '../assistant/Assistant.jsx';
import { asset } from '../../lib/env.js';
import { money } from '../../lib/format.js';
import '../../styles/footer.css';

const S = 'public/images/swag/';
const WORD = 'AURA STORE';

/**
 * The closing scene: what to know before ordering, a call to stay, the links, and the wordmark
 * rising from behind the same teal peaks as the home hero while the clouds drift in.
 */
export default function Footer() {
  const { categories, collections } = useCatalog();
  const { user, settings } = useSession();
  const scene = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress: p } = useScroll({ target: scene, offset: ['start end', 'end end'] });
  const wordY = useTransform(p, [0, 1], ['38%', '0%']);
  const cloudL = useTransform(p, [0, 1], ['-18vw', '0vw']);
  const cloudR = useTransform(p, [0, 1], ['18vw', '0vw']);
  const mv = (style) => (reduce ? undefined : style);

  const perks = [
    { icon: <Truck size={16} />, label: `Free shipping from ${money(settings.freeShippingThreshold)}` },
    { icon: <HandCoins size={16} />, label: 'Pay on delivery, cash or card' },
    { icon: <RotateCcw size={16} />, label: 'Free returns within 30 days' },
    { icon: <Globe2 size={16} />, label: 'Ships to 16 countries' },
  ];

  return (
    <footer className="site-footer ft">
      <ul className="wrap ft-perks" aria-label="Before you order">
        {perks.map((x) => <li key={x.label} className="ft-perk">{x.icon}<span>{x.label}</span></li>)}
      </ul>

      <div className="wrap ft-main">
        <section className="ft-cta" aria-labelledby="ft-cta-title">
          <h2 id="ft-cta-title" className="ft-cta-title">Stay restless.</h2>
          <p className="ft-cta-text">Members hear about each drop a day early, keep their saved pieces on every device and follow each order from the studio to the door.</p>
          <div className="ft-cta-actions">
            <Link to={user ? '/account' : '/signup'} className="ft-pill ft-pill--solid">{user ? 'Your account' : 'Join Aura'} <ArrowUpRight size={15} /></Link>
            <button type="button" className="ft-pill" onClick={openAssistant}><Sparkles size={15} /> Ask Aura Store</button>
          </div>
        </section>

        <div className="ft-cols">
          <nav aria-label="Shop">
            <p className="ft-h">Shop</p>
            <ul>
              <li><Link to="/shop">Everything</Link></li>
              <li><Link to="/shop?sort=new">New in</Link></li>
              {categories.map((c) => <li key={c.slug}><Link to={`/shop/${c.slug}`}>{c.name}</Link></li>)}
            </ul>
          </nav>
          <nav aria-label="Collections">
            <p className="ft-h">Collections</p>
            <ul>
              {collections.map((c) => <li key={c.slug}><Link to={`/collections/${c.slug}`}><span className="ft-dot" style={{ background: c.accent }} />{c.name}</Link></li>)}
            </ul>
          </nav>
          <nav aria-label="Help">
            <p className="ft-h">Help</p>
            <ul>
              <li><Link to="/help#shipping">Shipping &amp; delivery</Link></li>
              <li><Link to="/help#returns">Returns</Link></li>
              <li><Link to="/help#sizing">Size guide</Link></li>
              <li><Link to="/help#care">Care &amp; repairs</Link></li>
              <li><Link to="/help#payment">Paying on delivery</Link></li>
            </ul>
          </nav>
          <nav aria-label="Studio">
            <p className="ft-h">Studio</p>
            <ul>
              <li><Link to="/about">About Aura</Link></li>
              <li><Link to={user ? '/account' : '/signin'}>{user ? 'Your account' : 'Sign in'}</Link></li>
              <li><Link to="/wishlist">Saved pieces</Link></li>
              <li><button type="button" className="ft-linkbtn" onClick={openAssistant}>Ask the assistant</button></li>
            </ul>
          </nav>
        </div>
      </div>

      <div className="ft-scene" ref={scene} aria-hidden="true">
        <m.div className="ft-mark" style={mv({ y: wordY })}>
          <p className="ft-est">Est. MMXXV</p>
          <p className="ft-word">
            {[...WORD].map((ch, i) => <span key={i} className="ft-ch" style={{ '--i': i }}>{ch === ' ' ? ' ' : ch}</span>)}
          </p>
        </m.div>
        <div className="ft-peaks">
          <img className="ft-mtn ft-mtn--back" src={asset(`${S}mountain-b-band.webp`)} alt="" loading="lazy" />
          <img className="ft-mtn ft-mtn--left" src={asset(`${S}mountain-a-band.webp`)} alt="" loading="lazy" />
          <img className="ft-mtn ft-mtn--right" src={asset(`${S}mountain-a-band.webp`)} alt="" loading="lazy" />
        </div>
        <m.img className="ft-cloud ft-cloud--l" src={asset(`${S}cloud-a.webp`)} alt="" loading="lazy" style={mv({ x: cloudL })} />
        <m.img className="ft-cloud ft-cloud--r" src={asset(`${S}cloud-b.webp`)} alt="" loading="lazy" style={mv({ x: cloudR })} />
      </div>

      <div className="ft-bar">
        <div className="wrap ft-bar-in">
          <span className="ft-copy">© {new Date().getFullYear()} Aura Store · Designed in Tunis</span>
          <span className="ft-credit">Made by Hamzaoui Mouhib</span>
          <button type="button" className="ft-top" onClick={() => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })}>Back to top <ArrowUp size={14} /></button>
        </div>
      </div>
    </footer>
  );
}
