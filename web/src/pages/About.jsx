import { ArrowRight } from 'lucide-react';
import { useTitle } from '../hooks/index.js';
import { useCatalog } from '../state/catalog.js';
import { Img } from '../components/ui/Img.jsx';
import { LOOKS } from '../content/looks.js';
import { responsive } from '../lib/media.js';
import { Button } from '../components/ui/index.jsx';
import { LineReveal, Reveal, ImageReveal } from '../motion/index.jsx';

export default function About() {
  useTitle('Studio');
  const { collections, products } = useCatalog();
  const look = (n) => responsive(LOOKS[n - 1].image, LOOKS[n - 1].alt);
  return (
    <div className="about">
      <header className="wrap shop-head">
        <p className="meta">The studio · Est. MMXXV</p>
        <LineReveal as="h1" lines={['Clothes for', 'the hours', 'after dark.']} className="display-xl" inView={false} />
      </header>
      <section className="wrap about-grid">
        <ImageReveal className="about-img"><Img image={look(1)} ratio="4 / 5" sizes="(min-width: 1024px) 45vw, 100vw" alt={LOOKS[0].alt} /></ImageReveal>
        <div className="about-copy">
          <Reveal as="p" className="lead">Aura started in Tunis in 2025 with a simple brief: make the clothes we actually wore on the way home at 2 a.m. Heavy enough to feel protective, technical enough to deal with rain, quiet enough to disappear.</Reveal>
          <Reveal as="p" className="muted">Every piece is designed in our studio in Tunis and cut and sewn by two family workshops in northern Portugal. We release in drops rather than seasons: a collection goes up when it’s ready, and the core pieces stay in stock all year.</Reveal>
          <Reveal as="p" className="muted">We keep the palette almost entirely black and bone, and let a single violet thread run through it. It’s there in a lining, an embroidery, a halo on a chain: the aura, visible only when you look for it.</Reveal>
          <Reveal>
            <dl className="about-facts">
              <div><dt className="meta">Collections</dt><dd className="h2 num">{collections.length || 5}</dd></div>
              <div><dt className="meta">Pieces</dt><dd className="h2 num">{products.length || 34}</dd></div>
              <div><dt className="meta">Designed in</dt><dd className="h2">Tunis</dd></div>
              <div><dt className="meta">Made in</dt><dd className="h2">Portugal</dd></div>
            </dl>
          </Reveal>
          <Reveal><Button to="/collections" iconRight={<ArrowRight size={16} />}>See the collections</Button></Reveal>
        </div>
      </section>
      <section className="wrap section-sm about-team">
        <p className="meta">Built by</p>
        <p className="h2">Hamzaoui Mouhib, Farhaoui Mouhamed and Ben Hamouda.</p>
      </section>
    </div>
  );
}
