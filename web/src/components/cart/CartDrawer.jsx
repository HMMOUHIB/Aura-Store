import { Link, useNavigate } from '../../lib/nav.jsx';
import { m, AnimatePresence } from 'motion/react';
import { Minus, Plus, X, ArrowRight } from 'lucide-react';
import { Drawer, DrawerHeader } from '../ui/Overlay.jsx';
import { Button, EmptyState, Price } from '../ui/index.jsx';
import { useUI } from '../../state/ui.jsx';
import { useCart } from '../../state/cart.jsx';
import { useSession } from '../../state/session.jsx';
import { useCatalog } from '../../state/catalog.js';
import { money } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';
import { PieceImg } from '../product/PieceImg.jsx';

export function FreeShippingMeter({ subtotal }) {
  const { settings } = useSession();
  const goal = settings.freeShippingThreshold;
  const left = Math.max(0, goal - subtotal);
  const pct = Math.min(100, (subtotal / goal) * 100);
  return (
    <div className="ship-meter">
      <p className="body-sm">
        {left > 0 ? <>You’re <b className="num">{money(left)}</b> away from free shipping.</> : <>Your order ships free.</>}
      </p>
      <div className="ship-meter-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Progress to free shipping">
        <m.span className="ship-meter-fill" initial={false} animate={{ scaleX: pct / 100 }} transition={{ duration: 0.6, ease: ease.out }} />
      </div>
    </div>
  );
}

export function QtyStepper({ value, onChange, max = 10, label }) {
  return (
    <div className="qty" role="group" aria-label={label || 'Quantity'}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="One less"><Minus size={13} /></button>
      <span className="num" aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="One more"><Plus size={13} /></button>
    </div>
  );
}

export function CartLine({ line, onNavigate, compact }) {
  const cart = useCart();
  const ui = useUI();
  const p = line.product;
  const remove = () => {
    const undo = cart.remove(line.key);
    ui.toast({ title: 'Removed from your bag', message: p.name, action: { label: 'Undo', onClick: undo } });
  };
  return (
    <m.li
      layout="position"
      className="cart-line"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 32, transition: { duration: 0.22 } }}
      transition={{ duration: 0.4, ease: ease.out }}
    >
      <Link to={`/product/${p.slug}`} onClick={onNavigate} className="cart-line-img">
        <PieceImg product={p} ratio="4 / 5" sizes="96px" />
      </Link>
      <div className="cart-line-body">
        <div className="spread">
          <Link to={`/product/${p.slug}`} onClick={onNavigate} className="cart-line-name">{p.name}</Link>
          <span className="price num">{money(line.lineTotal)}</span>
        </div>
        <p className="meta cart-line-opts">{[line.color, line.size].filter(Boolean).join(' · ')}</p>
        {line.unavailable && <p className="body-sm cart-line-warn">{p.stock > 0 ? `Only ${p.stock} left: lower the quantity to check out.` : 'Sold out since you added it.'}</p>}
        {!compact && (
          <div className="spread cart-line-actions">
            <QtyStepper value={line.qty} max={Math.min(10, Math.max(1, p.stock))} onChange={(q) => cart.setQty(line.key, q)} label={`Quantity of ${p.name}`} />
            <button type="button" className="link-btn body-sm" onClick={remove}><X size={13} /> Remove</button>
          </div>
        )}
      </div>
    </m.li>
  );
}

export default function CartDrawer() {
  const ui = useUI();
  const cart = useCart();
  const navigate = useNavigate();
  const { bestsellers, products } = useCatalog();
  const inBag = new Set(cart.lines.map((l) => l.id));
  const addOns = products.filter((p) => p.category === 't-shirts' && p.stockStatus !== 'out' && !inBag.has(p.id) && p.price <= 65).slice(0, 3);
  const blocked = cart.lines.some((l) => l.unavailable);

  return (
    <Drawer open={ui.cartOpen} onClose={ui.closeCart} label="Your bag" className="cart-drawer">
      <DrawerHeader title={<>Bag <span className="dim num">{cart.count}</span></>} onClose={ui.closeCart} />
      {cart.lines.length === 0 ? (
        <div className="cart-empty">
          <EmptyState
            title="Your bag is empty"
            action={<Button onClick={() => { ui.closeCart(); navigate('/collections/afterdark'); }} iconRight={<ArrowRight size={16} />}>Shop the new drop</Button>}
          >
            Pieces you add stay here, even if you close the tab.
          </EmptyState>
          {bestsellers.length > 0 && (
            <div className="cart-suggest">
              <p className="meta">Most worn right now</p>
              <ul>
                {bestsellers.slice(0, 3).map((p) => (
                  <li key={p.id}>
                    <Link to={`/product/${p.slug}`} onClick={ui.closeCart} className="cart-suggest-item">
                      <PieceImg product={p} ratio="4 / 5" sizes="80px" />
                      <span className="body-sm">{p.name}</span>
                      <span className="body-sm muted num">{money(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="cart-scroll">
            <FreeShippingMeter subtotal={cart.subtotal} />
            <ul className="cart-lines">
              <AnimatePresence initial={false}>
                {cart.lines.map((l) => <CartLine key={l.key} line={l} onNavigate={ui.closeCart} />)}
              </AnimatePresence>
            </ul>
            {addOns.length > 0 && (
              <div className="cart-addons">
                <p className="meta">Finish it off</p>
                <ul>
                  {addOns.map((p) => (
                    <li key={p.id} className="cart-addon">
                      <PieceImg product={p} ratio="1 / 1" sizes="56px" />
                      <span className="grow">
                        <span className="body-sm cart-addon-name">{p.name}</span>
                        <Price price={p.price} compareAt={p.compareAtPrice} className="body-sm" />
                      </span>
                      <button type="button" className="chip" onClick={() => cart.add(p, { size: p.sizes[0], color: p.colors[0]?.name })} aria-label={`Add ${p.name}`}>
                        <Plus size={13} /> Add
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <footer className="cart-foot">
            <div className="spread">
              <span>Subtotal</span>
              <span className="price num cart-subtotal">{money(cart.subtotal)}</span>
            </div>
            <p className="body-sm dim">Shipping and codes are calculated at checkout. You pay when your order arrives.</p>
            <Button variant="accent" size="lg" block disabled={blocked} onClick={() => { ui.closeCart(); navigate('/checkout'); }} iconRight={<ArrowRight size={16} />}>
              Checkout
            </Button>
            <button type="button" className="link-btn body-sm cart-continue" onClick={ui.closeCart}>Continue shopping</button>
          </footer>
        </>
      )}
    </Drawer>
  );
}
