import { Link } from '../../lib/nav.jsx';
import { m } from 'motion/react';
import { Img } from '../../components/ui/Img.jsx';
import { responsive } from '../../lib/media.js';
import { LineReveal } from '../../motion/index.jsx';
import { ease } from '../../motion/tokens.js';

export default function AuthShell({ title, poster, image, children, foot }) {
  return (
    <div className="auth">
      <aside className="auth-visual" aria-hidden="true">
        <Img image={responsive(image)} sizes="50vw" priority />
        <div className="auth-visual-shade" />
        <LineReveal as="p" className="display-xl auth-poster" lines={poster} inView={false} delay={0.15} />
        <p className="meta auth-visual-mark">Aura Store · Est. MMXXV</p>
      </aside>
      <m.section className="auth-panel" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: ease.out, delay: 0.1 }}>
        <div className="auth-box">
          <h1 className="h1">{title}</h1>
          {children}
          {foot && <div className="auth-foot body-sm muted">{foot}</div>}
          <p className="body-sm dim auth-back"><Link to="/" className="link-btn">Back to the store</Link></p>
        </div>
      </m.section>
    </div>
  );
}
