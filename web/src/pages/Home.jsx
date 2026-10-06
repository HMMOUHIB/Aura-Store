import { useTitle } from '../hooks/index.js';
import { useCatalog } from '../state/catalog.js';
import SwagHero from '../components/home/SwagHero.jsx';
import SwagFeatured from '../components/home/SwagFeatured.jsx';
import ShopTheLook from '../components/home/ShopTheLook.jsx';
import FinalCta from '../components/home/FinalCta.jsx';
import { ErrorState } from '../components/ui/index.jsx';

export default function Home() {
  useTitle(null);
  const catalog = useCatalog();
  const drop = catalog.collections[0];
  return (
    <div className="home">
      <SwagHero />
      {catalog.isError ? (
        <div className="wrap section-sm"><ErrorState error={catalog.error} onRetry={catalog.refetch} title="The collection didn’t load" /></div>
      ) : (
        <>
          <SwagFeatured />
          {drop && <SwagFeatured id="drop" title={`New & Featured · ${drop.name}`} filter={(p) => p.collection === drop.slug} to={`/collections/${drop.slug}`} />}
          {catalog.categories.map((c) => (
            <SwagFeatured key={c.slug} id={c.slug} title={c.name} filter={(p) => p.category === c.slug} to={`/shop/${c.slug}`} />
          ))}
          <ShopTheLook />
        </>
      )}
      <FinalCta />
    </div>
  );
}
