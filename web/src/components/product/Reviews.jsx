import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { m } from 'motion/react';
import { Star } from 'lucide-react';
import { Stars, Button, Field, Input, Textarea, EmptyState, Skeleton } from '../ui/index.jsx';
import { Dialog } from '../ui/Overlay.jsx';
import { post } from '../../lib/api.js';
import { useUI } from '../../state/ui.jsx';
import { dateMonth, cx, plural } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';

const FIT_LABEL = { small: 'Runs small', true: 'True to size', large: 'Runs large' };

function FitMeter({ fit }) {
  const total = fit.small + fit.true + fit.large;
  if (!total) return null;
  const score = (fit.large - fit.small) / total; // -1 small … +1 large
  const verdict = Math.abs(score) < 0.2 ? 'True to size' : score > 0 ? 'Runs large' : 'Runs small';
  return (
    <div className="fit-meter">
      <p className="meta">Fit · from {plural(total, 'review')}</p>
      <p className="h4">{verdict}</p>
      <div className="fit-meter-track" aria-hidden="true">
        <span className="fit-meter-mid" />
        <m.span className="fit-meter-dot" initial={{ left: '50%' }} whileInView={{ left: `${50 + score * 45}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: ease.out }} />
      </div>
      <div className="fit-meter-labels meta" aria-hidden="true"><span>Small</span><span>True</span><span>Large</span></div>
    </div>
  );
}

function ReviewForm({ product, onDone }) {
  const qc = useQueryClient();
  const ui = useUI();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [fit, setFit] = useState('true');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const mut = useMutation({
    mutationFn: () => post('account.php', { action: 'review', productId: product.id, rating, title, body, fit: product.category === 'accessories' ? null : fit }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['product', product.slug] });
      qc.invalidateQueries({ queryKey: ['catalog'] });
      ui.toast({ title: 'Thanks for the review', message: 'It’s live on the product page.' });
      onDone();
    },
  });
  return (
    <form className="stack" style={{ '--stack': '18px' }} onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
      <fieldset className="rate-input">
        <legend className="field-label">Your rating</legend>
        <div className="rate-stars" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} star${n > 1 ? 's' : ''}`} aria-pressed={rating === n}
              className={cx('rate-star', (hover || rating) >= n && 'is-on')} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)}>
              <Star size={24} strokeWidth={1.4} fill="currentColor" />
            </button>
          ))}
        </div>
      </fieldset>
      {product.category !== 'accessories' && (
        <fieldset>
          <legend className="field-label">How does it fit?</legend>
          <div className="row" style={{ marginTop: 8, flexWrap: 'wrap' }}>
            {Object.entries(FIT_LABEL).map(([k, l]) => (
              <button key={k} type="button" className={cx('chip', fit === k && 'is-on')} aria-pressed={fit === k} onClick={() => setFit(k)}>{l}</button>
            ))}
          </div>
        </fieldset>
      )}
      <Field label="Title" htmlFor="rv-title"><Input id="rv-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required /></Field>
      <Field label="Your review" htmlFor="rv-body" hint="What you liked, how it wears, anything others should know."><Textarea id="rv-body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} required /></Field>
      {mut.error && <p className="field-error" role="alert">{mut.error.message}</p>}
      <Button type="submit" variant="accent" loading={mut.isPending} disabled={!rating}>Post review</Button>
    </form>
  );
}

export default function Reviews({ product, detail, loading }) {
  const [writing, setWriting] = useState(false);
  const [all, setAll] = useState(false);
  const reviews = detail?.reviews || [];
  const dist = detail?.ratingDistribution || {};
  const count = product.reviewCount;
  const shown = all ? reviews : reviews.slice(0, 4);

  return (
    <section className="reviews" id="reviews" aria-labelledby="reviews-title">
      <div className="reviews-summary">
        <h2 id="reviews-title" className="h2">Reviews</h2>
        {count > 0 ? (
          <>
            <div className="reviews-score">
              <span className="display num">{product.rating?.toFixed(1)}</span>
              <span><Stars value={product.rating || 0} size={15} /><span className="body-sm muted">{plural(count, 'review')}</span></span>
            </div>
            <ul className="reviews-dist" aria-label="Rating distribution">
              {[5, 4, 3, 2, 1].map((s) => {
                const n = dist[s] || 0;
                return (
                  <li key={s}>
                    <span className="meta num">{s}★</span>
                    <span className="reviews-bar"><m.span initial={{ scaleX: 0 }} whileInView={{ scaleX: count ? n / count : 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease: ease.out }} /></span>
                    <span className="meta num dim">{n}</span>
                  </li>
                );
              })}
            </ul>
            {detail?.fitFeedback && <FitMeter fit={detail.fitFeedback} />}
          </>
        ) : (
          <p className="muted body-sm">No reviews yet. Reviews open to customers once their order is delivered.</p>
        )}
        {detail?.canReview && <Button variant="ghost" onClick={() => setWriting(true)}>Write a review</Button>}
      </div>

      <div className="reviews-list">
        {loading ? (
          Array.from({ length: 2 }, (_, i) => <div key={i} className="review"><Skeleton style={{ height: 14, width: '40%' }} /><Skeleton style={{ height: 60, marginTop: 14 }} /></div>)
        ) : reviews.length === 0 ? (
          <EmptyState compact title="Be the first to review it">Bought this piece? Once it’s delivered, you can leave a review from here or from your order page.</EmptyState>
        ) : (
          <>
            {shown.map((r) => (
              <article key={r.id} className="review">
                <header className="spread">
                  <Stars value={r.rating} size={13} />
                  <span className="meta dim">{dateMonth(r.date)}</span>
                </header>
                <h3 className="h4 review-title">{r.title}</h3>
                <p className="muted review-body">{r.body}</p>
                <footer className="meta review-foot">
                  <span>{r.author}{r.location ? ` · ${r.location}` : ''}</span>
                  <span className="review-verified">Verified purchase</span>
                  {r.fit && <span>Fit: {FIT_LABEL[r.fit]}</span>}
                </footer>
              </article>
            ))}
            {reviews.length > 4 && !all && <Button variant="ghost" onClick={() => setAll(true)}>Show all {reviews.length} reviews</Button>}
          </>
        )}
      </div>
      <Dialog open={writing} onClose={() => setWriting(false)} title={`Review the ${product.name}`} size="md">
        <ReviewForm product={product} onDone={() => setWriting(false)} />
      </Dialog>
    </section>
  );
}
