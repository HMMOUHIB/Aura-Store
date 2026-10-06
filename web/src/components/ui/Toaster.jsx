import { createPortal } from 'react-dom';
import { m, AnimatePresence } from 'motion/react';
import { Check, X, AlertCircle } from 'lucide-react';
import { useUI } from '../../state/ui.jsx';
import { cx } from '../../lib/format.js';
import { Img } from './Img.jsx';
import { ease } from '../../motion/tokens.js';

export default function Toaster() {
  const { toasts, dismiss } = useUI();
  return createPortal(
    <div className="toaster" aria-live="polite" aria-atomic="false">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <m.div
            key={t.id}
            layout
            className={cx('toast', `toast--${t.tone}`)}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
            transition={{ duration: 0.4, ease: ease.out }}
            role={t.tone === 'error' ? 'alert' : 'status'}
          >
            {t.image ? <Img image={t.image} ratio="4 / 5" className="toast-img" sizes="48px" /> : (
              <span className="toast-icon" aria-hidden="true">{t.tone === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}</span>
            )}
            <div className="toast-text">
              <p className="toast-title">{t.title}</p>
              {t.message && <p className="toast-msg">{t.message}</p>}
            </div>
            {t.action && (
              <button type="button" className="toast-action" onClick={() => { t.action.onClick(); dismiss(t.id); }}>{t.action.label}</button>
            )}
            <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => dismiss(t.id)}><X size={14} /></button>
          </m.div>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  );
}
