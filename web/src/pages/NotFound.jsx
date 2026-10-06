import { useTitle } from '../hooks/index.js';
import { Button } from '../components/ui/index.jsx';
import { LineReveal } from '../motion/index.jsx';

export default function NotFound({ title = 'Lost in the dark', text = 'This page doesn’t exist, or it moved when the store was rebuilt. Everything else is where you left it.' }) {
  useTitle('Not found');
  return (
    <section className="wrap notfound">
      <p className="meta">Error 404</p>
      <LineReveal as="h1" lines={[title]} className="display" inView={false} />
      <p className="lead">{text}</p>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <Button to="/shop">Shop everything</Button>
        <Button to="/" variant="ghost">Back to the start</Button>
      </div>
    </section>
  );
}
