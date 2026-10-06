import { ArrowRight } from 'lucide-react';
import { useSession } from '../../state/session.jsx';
import { Button } from '../ui/index.jsx';
import { LineReveal, Reveal, Magnetic } from '../../motion/index.jsx';

export default function FinalCta() {
  const { user } = useSession();
  return (
    <section className="final" aria-labelledby="final-title">
      <div className="final-glow" aria-hidden="true" />
      <div className="wrap final-inner">
        <h2 id="final-title" className="sr-only">Enter the aura.</h2>
        <LineReveal as="p" className="display-xl final-title" lines={['Enter', <>the <span className="serif-i">aura.</span></>]} />
        <Reveal className="final-side" delay={0.2}>
          <p className="lead">Members hear about each drop a day early, keep their saved pieces across devices and follow every order from the studio to their door.</p>
          <div className="final-ctas">
            <Magnetic>
              <Button to={user ? '/collections/afterdark' : '/signup'} variant="accent" size="lg" iconRight={<ArrowRight size={16} />}>
                {user ? 'Shop the new drop' : 'Create your account'}
              </Button>
            </Magnetic>
            <Button to="/shop" variant="ghost" size="lg">Browse everything</Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
