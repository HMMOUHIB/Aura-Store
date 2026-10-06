import { useEffect, useState } from 'react';
import { Link, useNavigate } from '../lib/nav.jsx';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Wallet, Truck, Tag, X } from 'lucide-react';
import { post } from '../lib/api.js';
import { track } from '../lib/track.js';
import { useCart } from '../state/cart.jsx';
import { useSession } from '../state/session.jsx';
import { useUI } from '../state/ui.jsx';
import { useTitle, useDebounced } from '../hooks/index.js';
import { Button, EmptyState, Field, Input, Select, Segmented, Skeleton } from '../components/ui/index.jsx';
import { SignInForm, SignUpForm } from '../components/auth/AuthForms.jsx';
import { SHIP_COUNTRIES } from '../content/shipping.js';
import { money } from '../lib/format.js';
import { PieceImg } from '../components/product/PieceImg.jsx';

function Summary({ cart, quote, loading }) {
  return (
    <aside className="co-summary" aria-label="Order summary">
      <h2 className="h3">Your order</h2>
      <ul className="co-lines">
        {cart.lines.map((l) => (
          <li key={l.key} className="co-line">
            <span className="co-line-img"><PieceImg product={l.product} ratio="4 / 5" sizes="64px" /><span className="co-line-qty num">{l.qty}</span></span>
            <span className="grow">
              <span className="co-line-name">{l.product.name}</span>
              <span className="meta">{[l.color, l.size].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="price num">{money(l.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="co-totals">
        <div><dt>Subtotal</dt><dd className="num">{loading && !quote ? <Skeleton style={{ width: 60, height: 14 }} /> : money(quote?.subtotal ?? cart.subtotal)}</dd></div>
        {quote?.discount > 0 && <div className="co-discount"><dt>Code {quote.promo?.code}</dt><dd className="num">−{money(quote.discount)}</dd></div>}
        <div><dt>Shipping</dt><dd className="num">{quote ? (quote.shipping === 0 ? 'Free' : money(quote.shipping)) : '—'}</dd></div>
        <div className="co-total"><dt>Total</dt><dd className="num">{quote ? money(quote.total) : money(cart.subtotal)}</dd></div>
      </dl>
      <p className="body-sm dim co-note"><Wallet size={14} /> Nothing is charged now. You pay when the parcel arrives.</p>
    </aside>
  );
}

export default function Checkout() {
  useTitle('Checkout');
  const cart = useCart();
  const ui = useUI();
  const { user, settings } = useSession();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [authTab, setAuthTab] = useState('signin');
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState('');
  const [errors, setErrors] = useState({});
  const [ship, setShip] = useState({ name: '', line1: '', city: '', postal: '', country: 'France', phone: '' });

  useEffect(() => { if (cart.lines.length) track('checkout'); }, [cart.lines.length]);
  useEffect(() => {
    if (user) setShip((s) => ({ ...s, name: s.name || user.name, city: s.city || user.city || '', country: user.country && SHIP_COUNTRIES.includes(user.country) ? user.country : s.country }));
  }, [user]);

  const payload = useDebounced(JSON.stringify(cart.payload), 250);
  const quote = useQuery({
    queryKey: ['quote', payload, promo, user?.id],
    queryFn: () => post('checkout.php', { action: 'quote', items: JSON.parse(payload), promo }),
    enabled: cart.lines.length > 0,
    placeholderData: (prev) => prev,
  });
  const q = quote.data?.quote;

  const place = useMutation({
    mutationFn: () => post('checkout.php', { action: 'place', items: cart.payload, promo, shipping: ship }),
    onSuccess: (r) => {
      cart.clear();
      qc.invalidateQueries({ queryKey: ['catalog'] });
      qc.invalidateQueries({ queryKey: ['account'] });
      qc.invalidateQueries({ queryKey: ['session'] });
      navigate(`/order/${r.order.id}`, { replace: true, state: { order: r.order, fresh: true } });
    },
    onError: (err) => {
      if (err.field) setErrors({ [err.field]: err.message });
      if (err.code === 'cart') qc.invalidateQueries({ queryKey: ['catalog'] });
    },
  });

  if (!cart.lines.length && !place.isPending) {
    return (
      <div className="wrap section">
        <EmptyState title="Your bag is empty" action={<Button to="/shop">Shop everything</Button>}>Add a piece or two, then come back here to check out.</EmptyState>
      </div>
    );
  }

  const set = (k) => (e) => { setShip((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: null })); };
  const submit = (e) => {
    e.preventDefault();
    const req = { name: 'Add your full name.', line1: 'Add your street address.', city: 'Add your city.', postal: 'Add your postal code.' };
    const missing = Object.fromEntries(Object.entries(req).filter(([k]) => !ship[k].trim()));
    setErrors(missing);
    if (Object.keys(missing).length) { document.getElementById(`co-${Object.keys(missing)[0]}`)?.focus(); return; }
    place.mutate();
  };
  const problems = q?.problems || [];

  return (
    <div className="wrap checkout">
      <header className="co-head">
        <Link to="/" className="meta">Aura Store</Link>
        <h1 className="h1">Checkout</h1>
        <p className="body-sm muted row"><Lock size={14} /> Secure checkout · prices confirmed by the store</p>
      </header>

      <div className="co-grid">
        <div className="co-main">
          <section className="co-section" aria-labelledby="co-account">
            <h2 id="co-account" className="co-step"><span className="num">01</span> Account</h2>
            {user ? (
              <p className="body-sm">Ordering as <b>{user.name}</b> · {user.email}</p>
            ) : (
              <div className="co-auth">
                <p className="muted body-sm">Orders are tied to an account so you can follow them to your door. Your bag stays as it is.</p>
                <Segmented label="Account" value={authTab} onChange={setAuthTab} options={[{ value: 'signin', label: 'Sign in' }, { value: 'signup', label: 'Create account' }]} />
                {authTab === 'signin' ? <SignInForm compact /> : <SignUpForm />}
              </div>
            )}
          </section>

          <form id="co-form" onSubmit={submit} noValidate>
            <fieldset className="co-section" disabled={!user} aria-labelledby="co-ship">
              <h2 id="co-ship" className="co-step"><span className="num">02</span> Delivery address</h2>
              <div className="co-fields">
                <Field label="Full name" htmlFor="co-name" error={errors.name} className="span-2"><Input id="co-name" autoComplete="name" value={ship.name} onChange={set('name')} invalid={!!errors.name} /></Field>
                <Field label="Street and number" htmlFor="co-line1" error={errors.line1} className="span-2"><Input id="co-line1" autoComplete="street-address" value={ship.line1} onChange={set('line1')} invalid={!!errors.line1} /></Field>
                <Field label="City" htmlFor="co-city" error={errors.city}><Input id="co-city" autoComplete="address-level2" value={ship.city} onChange={set('city')} invalid={!!errors.city} /></Field>
                <Field label="Postal code" htmlFor="co-postal" error={errors.postal}><Input id="co-postal" autoComplete="postal-code" value={ship.postal} onChange={set('postal')} invalid={!!errors.postal} /></Field>
                <Field label="Country" htmlFor="co-country"><Select id="co-country" autoComplete="country-name" value={ship.country} onChange={set('country')}>{SHIP_COUNTRIES.map((c) => <option key={c}>{c}</option>)}</Select></Field>
                <Field label="Phone" htmlFor="co-phone" optional hint="For the courier, only if they can’t find you."><Input id="co-phone" type="tel" autoComplete="tel" value={ship.phone} onChange={set('phone')} /></Field>
              </div>
            </fieldset>

            <fieldset className="co-section" disabled={!user} aria-labelledby="co-pay">
              <h2 id="co-pay" className="co-step"><span className="num">03</span> Delivery &amp; payment</h2>
              <div className="co-option is-on">
                <Truck size={18} strokeWidth={1.5} />
                <span className="grow"><b>Standard delivery</b><span className="body-sm muted">Leaves the studio in 1–2 working days. Free over {money(settings.freeShippingThreshold)}.</span></span>
                <span className="num">{q ? (q.shipping === 0 ? 'Free' : money(q.shipping)) : '—'}</span>
              </div>
              <div className="co-option is-on">
                <Wallet size={18} strokeWidth={1.5} />
                <span className="grow"><b>Pay on delivery</b><span className="body-sm muted">Cash or card to the courier when the parcel arrives. No card details needed here.</span></span>
              </div>

              <div className="co-promo">
                {q?.promo ? (
                  <p className="co-promo-on body-sm"><Tag size={14} /> <b>{q.promo.code}</b> · {q.promo.description} <button type="button" className="icon-btn" aria-label="Remove code" onClick={() => { setPromo(''); setPromoInput(''); }}><X size={14} /></button></p>
                ) : (
                  <Field label="Promo code" htmlFor="co-promo" optional error={promo && q?.promoError}>
                    <span className="row">
                      <Input id="co-promo" value={promoInput} onChange={(e) => setPromoInput(e.target.value.toUpperCase())} placeholder="WELCOME10" autoComplete="off" />
                      <Button variant="ghost" onClick={() => setPromo(promoInput.trim())} disabled={!promoInput.trim()} loading={quote.isFetching && promo === promoInput.trim()}>Apply</Button>
                    </span>
                  </Field>
                )}
              </div>
            </fieldset>

            {problems.length > 0 && (
              <div className="co-problems" role="alert">
                {problems.map((p, i) => <p key={i} className="body-sm">{p.message}</p>)}
                <button type="button" className="link-btn body-sm" onClick={ui.openCart}>Adjust in your bag</button>
              </div>
            )}
            {place.error && !place.error.field && <p className="form-error" role="alert">{place.error.message}</p>}

            <Button type="submit" variant="accent" size="lg" block loading={place.isPending} disabled={!user || problems.length > 0 || !q}>
              {user ? `Place order · ${q ? money(q.total) : '…'}` : 'Sign in to place your order'}
            </Button>
            <p className="body-sm dim co-terms">By placing the order you agree to pay the courier on delivery. Free returns within 30 days.</p>
          </form>
        </div>
        <Summary cart={cart} quote={q} loading={quote.isLoading} />
      </div>
    </div>
  );
}
