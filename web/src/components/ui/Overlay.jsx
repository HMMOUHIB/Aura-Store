import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { m, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';
import { useFocusTrap, useScrollLock, useMediaQuery } from '../../hooks/index.js';
import { cx } from '../../lib/format.js';
import { dur, ease } from '../../motion/tokens.js';

function Panel({ onClose, label, className, children, variants, role = 'dialog', style }) {
  const ref = useRef(null);
  useFocusTrap(ref, true, onClose);
  useScrollLock(true);
  return (
    <m.div ref={ref} role={role} aria-modal="true" aria-label={label} tabIndex={-1} className={className} style={style}
      initial="closed" animate="open" exit="closed" variants={variants}>
      {children}
    </m.div>
  );
}

const backdrop = (
  <m.div className="overlay-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    transition={{ duration: dur.std, ease: 'linear' }} />
);

/** Side drawer (cart, filters, menu). */
export function Drawer({ open, onClose, label, side = 'right', className, children, width }) {
  const x = side === 'right' ? '100%' : '-100%';
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="overlay" key="drawer">
          <div onClick={onClose}>{backdrop}</div>
          <Panel
            onClose={onClose}
            label={label}
            className={cx('drawer', `drawer--${side}`, className)}
            style={width ? { '--drawer-w': width } : undefined}
            variants={{
              open: { x: 0, transition: { duration: 0.5, ease: ease.out } },
              closed: { x, transition: { duration: 0.32, ease: ease.inOut } },
            }}
          >
            {children}
          </Panel>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** Centered dialog on desktop, bottom sheet on phones. */
export function Dialog({ open, onClose, title, description, className, children, size = 'md', footer }) {
  const phone = useMediaQuery('(max-width: 639px)');
  const variants = phone
    ? { open: { y: 0, transition: { duration: 0.46, ease: ease.out } }, closed: { y: '100%', transition: { duration: 0.28, ease: ease.inOut } } }
    : { open: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.36, ease: ease.out } }, closed: { opacity: 0, y: 12, scale: 0.98, transition: { duration: 0.18 } } };
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={cx('overlay', 'overlay--center', phone && 'overlay--sheet')} key="dialog">
          <div onClick={onClose}>{backdrop}</div>
          <Panel onClose={onClose} label={title} className={cx('dialog', `dialog--${size}`, phone && 'dialog--sheet', className)} variants={variants}>
            <header className="dialog-head">
              <div>
                <h2 className="h3">{title}</h2>
                {description && <p className="body-sm muted dialog-desc">{description}</p>}
              </div>
              <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
            </header>
            <div className="dialog-body">{children}</div>
            {footer && <footer className="dialog-foot">{footer}</footer>}
          </Panel>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function DrawerHeader({ title, onClose, children }) {
  return (
    <header className="drawer-head">
      <h2 className="h3">{title}</h2>
      {children}
      <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
    </header>
  );
}
