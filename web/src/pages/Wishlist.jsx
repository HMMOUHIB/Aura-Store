import { Link } from '../lib/nav.jsx';
import { useCatalog } from '../state/catalog.js';
import { useWishlist } from '../state/wishlist.jsx';
import { useSession } from '../state/session.jsx';
import { useTitle } from '../hooks/index.js';
import { ProductCard, ProductCardSkeleton } from '../components/product/ProductCard.jsx';
import { Button, EmptyState } from '../components/ui/index.jsx';
import { LineReveal } from '../motion/index.jsx';
import { plural } from '../lib/format.js';

export default function Wishlist() {
  useTitle('Saved pieces');
  const wish = useWishlist();
  const { user } = useSession();
  const { byId, isLoading, bestsellers } = useCatalog();
  const items = wish.ids.map((id) => byId.get(id)).filter(Boolean);
  return (
    <div className="wrap wishlist">
      <header className="shop-head">
        <p className="meta">{plural(items.length, 'piece')}</p>
        <LineReveal as="h1" lines={['Saved']} className="display-xl" inView={false} />
        {!user && items.length > 0 && <p className="body-sm muted"><Link to="/signin?next=/wishlist" className="link-btn">Sign in</Link> to keep these on every device. They’re saved in this browser for now.</p>}
      </header>
      {isLoading ? (
        <div className="shop-grid shop-grid--4">{Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}</div>
      ) : items.length === 0 ? (
        <>
          <EmptyState title="Nothing saved yet" action={<Button to="/shop">Start browsing</Button>}>
            Tap the heart on any piece to keep it here. We’ll tell you when a saved piece comes back in stock.
          </EmptyState>
          {bestsellers.length > 0 && (
            <section aria-labelledby="wl-best">
              <h2 id="wl-best" className="h2" style={{ marginBottom: 24 }}>Most worn right now</h2>
              <div className="shop-grid shop-grid--4">{bestsellers.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}</div>
            </section>
          )}
        </>
      ) : (
        <div className="shop-grid shop-grid--4">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </div>
  );
}
