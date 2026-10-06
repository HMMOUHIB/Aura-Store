import { Link } from '../lib/nav.jsx';
import { ArrowUpRight } from 'lucide-react';
import { useCatalog } from '../state/catalog.js';
import { useTitle } from '../hooks/index.js';
import { Img } from '../components/ui/Img.jsx';
import { ErrorState, Skeleton } from '../components/ui/index.jsx';
import { LineReveal, Reveal, ImageReveal } from '../motion/index.jsx';
import { dateMonth } from '../lib/format.js';

export default function Collections() {
  useTitle('Collections');
  const { collections, products, isLoading, isError, error, refetch } = useCatalog();
  return (
    <div className="colsx">
      <header className="wrap shop-head">
        <p className="meta">{collections.length || 5} collections · {products.length || ''} pieces</p>
        <LineReveal as="h1" lines={['Collections']} className="display-xl" inView={false} />
        <p className="lead">Each collection begins with a single constraint and a single drop date. They’re designed to be worn together, across seasons.</p>
      </header>
      <div className="wrap colsx-list">
        {isError && <ErrorState error={error} onRetry={refetch} />}
        {isLoading && Array.from({ length: 3 }, (_, i) => <Skeleton key={i} ratio="16 / 7" style={{ marginBottom: 24 }} />)}
        {collections.map((c, i) => {
          const items = products.filter((p) => p.collection === c.slug);
          return (
            <article key={c.slug} className="colsx-item" style={{ '--c-accent': c.accent }}>
              <Link to={`/collections/${c.slug}`} className="colsx-link">
                <ImageReveal className="colsx-media" from={i % 2 ? 'right' : 'left'}>
                  <Img image={c.cover} sizes="(min-width: 1024px) 60vw, 100vw" priority={i === 0} />
                </ImageReveal>
                <Reveal className="colsx-copy">
                  <p className="meta">Collection {c.number} · {dateMonth(c.releasedAt)}</p>
                  <h2 className="display colsx-name">{c.name}</h2>
                  <p className="h3">{c.tagline}</p>
                  <p className="muted">{c.description}</p>
                  <ul className="colsx-thumbs" aria-hidden="true">
                    {items.slice(0, 4).map((p) => <li key={p.id}><Img image={p.images[0]} ratio="4 / 5" sizes="72px" /></li>)}
                  </ul>
                  <span className="link-arrow">{items.length} pieces <ArrowUpRight size={15} /></span>
                </Reveal>
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
