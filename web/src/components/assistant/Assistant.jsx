import { useEffect, useRef, useState } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { ArrowUp, X, Sparkles, RotateCcw } from 'lucide-react';
import { Link } from '../../lib/nav.jsx';
import { post } from '../../lib/api.js';
import { useSession } from '../../state/session.jsx';
import { useCatalog } from '../../state/catalog.js';
import { useFocusTrap } from '../../hooks/index.js';
import { PieceImg } from '../product/PieceImg.jsx';
import { cx, money } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';
import '../../styles/assistant.css';

const KEY = (surface) => `aura-assistant-${surface}`;
const read = (k) => { try { return JSON.parse(window.sessionStorage.getItem(k)) || null; } catch { return null; } };
const write = (k, v) => { try { window.sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* the chat still works for this page */ } };

const START = {
  store: ["What's new?", 'Help me pick a size', 'Track my order', 'Shipping & returns'],
  admin: ['Stock report', 'Customer overview', 'Sales this month', 'Orders to pack'],
};
const MODE_LABEL = { admin: 'Analyst', store: 'Store assistant' };

/** Opens the assistant from anywhere (footer links, help pages). */
export const openAssistant = () => window.dispatchEvent(new Event('aura:assistant'));

/**
 * The Aura Store assistant: a floating pill that opens a chat panel. Questions go to api/assistant.php,
 * which knows who is asking and what the store holds; pieces named in a reply show up as cards.
 * In the Command Center it holds two separate chats: the Analyst (stock, customers, sales) and the
 * Store assistant exactly as customers meet it.
 */
export default function Assistant({ surface = 'store', className }) {
  const { user } = useSession();
  const { bySlug } = useCatalog();
  const modes = surface === 'admin' ? ['admin', 'store'] : ['store'];
  const keyOf = (md) => KEY(surface === 'admin' ? `admin-${md}` : md);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(modes[0]);
  const [threads, setThreads] = useState(() => Object.fromEntries(modes.map((md) => [md, read(keyOf(md)) || []])));
  const [chipsBy, setChipsBy] = useState(START);
  const msgs = threads[mode] || [];
  const chips = chipsBy[mode];
  const push = (md, item) => setThreads((t) => ({ ...t, [md]: [...(t[md] || []), item] }));
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const panel = useRef(null);
  const list = useRef(null);
  const input = useRef(null);
  useFocusTrap(panel, open, () => setOpen(false));
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener('aura:assistant', show);
    return () => window.removeEventListener('aura:assistant', show);
  }, []);

  useEffect(() => { Object.entries(threads).forEach(([md, list]) => write(keyOf(md), list.slice(-30))); }, [threads]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [msgs.length, busy, open, mode]);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 250); }, [open]);

  const first = user?.name?.split(' ')[0];
  const greeting = mode === 'admin'
    ? `Hi ${first || 'there'}. I'm the Analyst: ask me about stock, customers, sales or the order queue. I read the live numbers.`
    : surface === 'admin'
      ? 'This is the Store assistant exactly as customers meet it on the site. Ask it what a shopper would.'
      : `Hi${first ? ` ${first}` : ''}, I'm Aura Store. Ask me about pieces, sizes, shipping or your orders.`;

  const send = async (q) => {
    const message = (q ?? text).trim();
    if (!message || busy) return;
    setText('');
    const md = mode; // the answer lands in the chat it was asked in, even if the tab changes meanwhile
    const history = msgs.slice(-8).map(({ role, content }) => ({ role, content }));
    push(md, { role: 'user', content: message });
    setBusy(true);
    try {
      const r = await post('assistant.php', { message, history, surface: md });
      push(md, { role: 'assistant', content: r.reply, products: r.products || [], basic: r.mode === 'basic' });
      if (r.quickReplies?.length) setChipsBy((c) => ({ ...c, [md]: r.quickReplies }));
    } catch (e) {
      push(md, { role: 'assistant', content: e.message, error: true });
    } finally {
      setBusy(false);
    }
  };

  const reset = () => { setThreads((t) => ({ ...t, [mode]: [] })); setChipsBy((c) => ({ ...c, [mode]: START[mode] })); };

  return (
    <>
      <AnimatePresence>
        {!open && (
          <m.button type="button" className={cx('ai-launch', className)} onClick={() => setOpen(true)} aria-label="Ask Aura Store"
            initial={{ opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.9 }} transition={{ duration: 0.35, ease: ease.out }}>
            <span className="ai-launch-dot" aria-hidden="true" />
            <Sparkles size={16} />
            <span className="ai-launch-label">Ask Aura Store</span>
          </m.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <m.div ref={panel} className={cx('ai-panel', surface === 'admin' && 'ai-panel--admin', mode === 'admin' && 'ai-panel--analyst')} role="dialog" aria-modal="false" aria-labelledby="ai-title"
            initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.38, ease: ease.out }}>
            <header className="ai-head">
              <div>
                <p id="ai-title" className="ai-title">Aura Store</p>
                <p className="ai-sub"><span className="ai-online" aria-hidden="true" /> {mode === 'admin' ? 'Analyst · stock, customers, sales' : 'Store assistant'}</p>
              </div>
              <div className="ai-head-tools">
                {msgs.length > 0 && <button type="button" className="ai-icon" onClick={reset} aria-label="Start a new conversation"><RotateCcw size={15} /></button>}
                <button type="button" className="ai-icon" onClick={() => setOpen(false)} aria-label="Close the assistant"><X size={17} /></button>
              </div>
            </header>

            {modes.length > 1 && (
              <div className="ai-modes" role="tablist" aria-label="Choose an assistant">
                {modes.map((md) => (
                  <button key={md} type="button" role="tab" aria-selected={mode === md} className={cx('ai-mode', mode === md && 'is-on')} onClick={() => setMode(md)}>
                    {mode === md && <m.span layoutId="ai-mode-bg" className="ai-mode-bg" transition={{ duration: 0.3, ease: ease.out }} />}
                    <span className="ai-mode-label">{MODE_LABEL[md]}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="ai-list" ref={list} aria-live="polite">
              <p className="ai-msg ai-msg--bot">{greeting}</p>
              {msgs.map((msg, i) => (
                <div key={i} className={cx('ai-turn', msg.role === 'user' && 'is-user')}>
                  <p className={cx('ai-msg', msg.role === 'user' ? 'ai-msg--user' : 'ai-msg--bot', msg.error && 'is-error')}>{msg.content}</p>
                  {msg.basic && <p className="ai-note">Quick answer from the store — the AI assistant is offline right now.</p>}
                  {msg.products?.length > 0 && (
                    <div className="ai-pieces">
                      {msg.products.map((slug) => bySlug.get(slug)).filter(Boolean).map((p) => (
                        <Link key={p.id} to={`/product/${p.slug}`} className="ai-piece" onClick={() => setOpen(false)}>
                          <PieceImg product={p} ratio="1 / 1" sizes="64px" />
                          <span><b>{p.name}</b>{money(p.price)}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {busy && <p className="ai-msg ai-msg--bot ai-typing" aria-label="Aura Store is typing"><span /><span /><span /></p>}
            </div>

            <div className="ai-chips">
              {chips.map((c) => <button key={c} type="button" className="ai-chip" onClick={() => send(c)} disabled={busy}>{c}</button>)}
            </div>
            <form className="ai-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
              <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={mode === 'admin' ? 'Ask about stock, customers, sales…' : 'Ask about a piece, a size, an order…'} aria-label="Your question" />
              <button type="submit" className="ai-send" disabled={!text.trim() || busy} aria-label="Send"><ArrowUp size={17} /></button>
            </form>
            <p className="ai-foot">An AI assistant: it can be wrong. Your account page always has the real order status.</p>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
