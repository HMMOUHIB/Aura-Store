import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTitle } from '../hooks/index.js';
import { useSession } from '../state/session.jsx';
import { SizeTable } from '../components/product/SizeGuide.jsx';
import { DELIVERY_TIMES, SHIP_COUNTRIES } from '../content/shipping.js';
import { LineReveal, Reveal } from '../motion/index.jsx';
import { money } from '../lib/format.js';

export default function Help() {
  useTitle('Help');
  const { settings } = useSession();
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    return () => clearTimeout(t);
  }, [hash]);

  const sections = [
    ['shipping', 'Shipping & delivery'], ['returns', 'Returns'], ['sizing', 'Size guide'], ['care', 'Care & repairs'], ['payment', 'Paying on delivery'],
  ];
  return (
    <div className="wrap help">
      <header className="shop-head">
        <p className="meta">Help</p>
        <LineReveal as="h1" lines={['How it works']} className="display" inView={false} />
        <p className="lead">Everything about getting a piece to your door, making it fit and keeping it for years. Anything else: {settings.storeEmail}.</p>
      </header>
      <div className="help-grid">
        <nav className="help-nav" aria-label="Help topics">
          <ul>{sections.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul>
        </nav>
        <div className="help-body">
          <Reveal as="section" id="shipping" className="help-section">
            <h2 className="h2">Shipping &amp; delivery</h2>
            <p>Orders leave the studio within one to two working days. Shipping is free on orders over <b>{money(settings.freeShippingThreshold)}</b>; below that it’s a flat <b>{money(settings.shippingFee)}</b>.</p>
            <table className="help-table">
              <thead><tr><th scope="col">Destination</th><th scope="col">Delivery</th></tr></thead>
              <tbody>{DELIVERY_TIMES.map((d) => <tr key={d.region}><td>{d.region}</td><td className="num">{d.days}</td></tr>)}</tbody>
            </table>
            <p className="body-sm muted">We currently ship to {SHIP_COUNTRIES.join(', ')}.</p>
          </Reveal>
          <Reveal as="section" id="returns" className="help-section">
            <h2 className="h2">Returns</h2>
            <p>Returns are free within <b>30 days</b> of delivery, for pieces unworn and with their labels. Write to {settings.storeEmail} with your order number; we book the pickup and refund as soon as the parcel is back at the studio.</p>
            <p className="body-sm muted">Socks and the balaclava can’t be returned once opened, for hygiene reasons.</p>
          </Reveal>
          <Reveal as="section" id="sizing" className="help-section">
            <h2 className="h2">Size guide</h2>
            <p>Garment measurements in centimetres, taken flat. Each product page also says how that piece is cut (oversized, boxy, longline) and what reviewers say about the fit.</p>
            <h3 className="h4 help-sub">Hoodies &amp; T-shirts</h3><SizeTable kind="tops" />
            <h3 className="h4 help-sub">Jackets</h3><SizeTable kind="outerwear" />
            <h3 className="h4 help-sub">Pants</h3><SizeTable kind="pants" />
          </Reveal>
          <Reveal as="section" id="care" className="help-section">
            <h2 className="h2">Care &amp; repairs</h2>
            <p>Heavyweight cotton keeps its shape longest when it’s washed cold, inside out, and dried flat. Technical shells need a cold wash without softener and a short tumble dry to reactivate their water repellency. Every product page lists the exact care for that piece.</p>
            <p>Jackets are designed to last a decade. For the first <b>two years</b> we repair broken zips, seams and snaps free of charge: write to the studio with a photo.</p>
          </Reveal>
          <Reveal as="section" id="payment" className="help-section">
            <h2 className="h2">Paying on delivery</h2>
            <p>You don’t enter card details on the site. When the courier arrives, you pay the order total in cash or by card. Your order page shows the exact amount, including any code you used.</p>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
