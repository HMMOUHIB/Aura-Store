import { forwardRef, useId, useState } from 'react';
import { Link } from '../../lib/nav.jsx';
import { m, AnimatePresence } from 'motion/react';
import { ChevronDown, Star } from 'lucide-react';
import { cx, money } from '../../lib/format.js';
import { dur, ease } from '../../motion/tokens.js';

/* ── Button ──────────────────────────────────────────────────────── */
export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', to, href, loading, block, icon, iconRight, className, children, disabled, ...rest },
  ref,
) {
  const cls = cx('btn', `btn--${variant}`, `btn--${size}`, block && 'btn--block', loading && 'is-loading', className);
  const inner = (
    <>
      {loading && <span className="btn-spinner" aria-hidden="true" />}
      {icon && <span className="btn-icon" aria-hidden="true">{icon}</span>}
      {children != null && <span className="btn-label">{children}</span>}
      {iconRight && <span className="btn-icon btn-icon--right" aria-hidden="true">{iconRight}</span>}
    </>
  );
  if (to) return <Link ref={ref} to={to} className={cls} {...rest}>{inner}</Link>;
  if (href) return <a ref={ref} href={href} className={cls} {...rest}>{inner}</a>;
  return (
    <button ref={ref} type="button" className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {inner}
    </button>
  );
});

export const IconButton = forwardRef(function IconButton({ label, className, children, badge, to, ...rest }, ref) {
  const content = (
    <>
      {children}
      {badge != null && badge !== 0 && <span className="icon-btn-badge num">{badge}</span>}
    </>
  );
  if (to) return <Link ref={ref} to={to} className={cx('icon-btn', className)} aria-label={label} title={label} {...rest}>{content}</Link>;
  return (
    <button ref={ref} type="button" className={cx('icon-btn', className)} aria-label={label} title={label} {...rest}>
      {content}
    </button>
  );
});

/* ── form fields ─────────────────────────────────────────────────── */
export function Field({ label, hint, error, children, className, htmlFor, optional }) {
  return (
    <div className={cx('field', error && 'has-error', className)}>
      {label && (
        <label className="field-label" htmlFor={htmlFor}>
          {label}{optional && <span className="field-optional"> · optional</span>}
        </label>
      )}
      {children}
      {error ? <p className="field-error" role="alert">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

export const Input = forwardRef(function Input({ className, invalid, ...rest }, ref) {
  return <input ref={ref} className={cx('input', className)} aria-invalid={invalid || undefined} {...rest} />;
});

export const Textarea = forwardRef(function Textarea({ className, invalid, ...rest }, ref) {
  return <textarea ref={ref} className={cx('input', 'textarea', className)} aria-invalid={invalid || undefined} {...rest} />;
});

export const Select = forwardRef(function Select({ className, children, ...rest }, ref) {
  return (
    <span className={cx('select-wrap', className)}>
      <select ref={ref} className="input select" {...rest}>{children}</select>
      <ChevronDown size={16} aria-hidden="true" className="select-chevron" />
    </span>
  );
});

export function Checkbox({ label, className, ...rest }) {
  return (
    <label className={cx('check', className)}>
      <input type="checkbox" {...rest} />
      <span className="check-box" aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}

export function Switch({ checked, onChange, label, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled}
      className={cx('switch', checked && 'is-on')} onClick={() => onChange(!checked)}>
      <span className="switch-knob" />
    </button>
  );
}

export function Segmented({ options, value, onChange, label, size = 'md' }) {
  const id = useId();
  return (
    <div className={cx('segmented', `segmented--${size}`)} role="radiogroup" aria-label={label}>
      {options.map((o) => {
        const v = typeof o === 'string' ? o : o.value;
        const l = typeof o === 'string' ? o : o.label;
        const on = v === value;
        return (
          <button key={v} type="button" role="radio" aria-checked={on} className={cx('segmented-opt', on && 'is-on')} onClick={() => onChange(v)}>
            {on && <m.span layoutId={`seg-${id}`} className="segmented-pill" transition={{ duration: dur.std, ease: ease.out }} />}
            <span className="segmented-label">{l}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ── small display pieces ────────────────────────────────────────── */
export function Badge({ tone = 'default', children, className, dot }) {
  return (
    <span className={cx('badge', `badge--${tone}`, className)}>
      {dot && <span className="badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export function Price({ price, compareAt, className, size }) {
  const sale = compareAt && compareAt > price;
  return (
    <span className={cx('price-group', size && `price-group--${size}`, className)}>
      <span className={cx('price num', sale && 'price--sale')}>{money(price)}</span>
      {sale && (
        <>
          <s className="price-compare num" aria-label={`was ${money(compareAt)}`}>{money(compareAt)}</s>
          <span className="price-off">−{Math.round((1 - price / compareAt) * 100)}%</span>
        </>
      )}
    </span>
  );
}

export function Stars({ value = 0, size = 13, className, label = true }) {
  const full = Math.round(value * 2) / 2;
  return (
    <span className={cx('stars', className)} role={label ? 'img' : undefined} aria-label={label ? `${value.toFixed(1)} out of 5` : undefined}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="star" aria-hidden="true">
          <Star size={size} strokeWidth={1.5} />
          <span className="star-fill" style={{ width: `${Math.max(0, Math.min(1, full - i + 1)) * 100}%` }}>
            <Star size={size} strokeWidth={1.5} fill="currentColor" />
          </span>
        </span>
      ))}
    </span>
  );
}

export function Skeleton({ className, style, ratio }) {
  return <span className={cx('skeleton', className)} style={{ aspectRatio: ratio, ...style }} aria-hidden="true" />;
}

export function Kbd({ children }) {
  return <kbd className="kbd">{children}</kbd>;
}

/* ── accordion ───────────────────────────────────────────────────── */
export function Accordion({ items, defaultOpen = null }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="accordion">
      {items.map((it, i) => {
        const on = open === i;
        const id = `acc-${it.title.replace(/\W+/g, '-').toLowerCase()}`;
        return (
          <div key={it.title} className={cx('accordion-item', on && 'is-open')}>
            <h3>
              <button type="button" className="accordion-trigger" aria-expanded={on} aria-controls={id} onClick={() => setOpen(on ? null : i)}>
                <span>{it.title}</span>
                <span className="accordion-sign" aria-hidden="true" />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {on && (
                <m.div
                  id={id}
                  className="accordion-panel"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: dur.std, ease: ease.out }}
                >
                  <div className="accordion-body">{it.content}</div>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

/* ── brand mark ──────────────────────────────────────────────────── */
export function Mark({ size = 22, className }) {
  return (
    <svg className={cx('mark', className)} width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="11" fill="none" stroke="var(--accent)" strokeWidth="1.6" />
      <circle cx="18.6" cy="13.8" r="9" fill="var(--bg)" />
      <circle cx="18.6" cy="13.8" r="9" fill="none" stroke="currentColor" strokeOpacity=".28" strokeWidth="1" />
    </svg>
  );
}

export function Logo({ className, sub }) {
  return (
    <span className={cx('logo', className)}>
      <Mark />
      <span className="logo-word">Aura</span>
      {sub && <span className="logo-sub meta">{sub}</span>}
    </span>
  );
}

/* ── states ──────────────────────────────────────────────────────── */
export function EmptyState({ title, children, action, icon, className, compact }) {
  return (
    <div className={cx('empty', compact && 'empty--compact', className)}>
      <div className="empty-mark" aria-hidden="true">{icon || <Mark size={44} />}</div>
      <h2 className="h3 empty-title">{title}</h2>
      {children && <div className="empty-text muted">{children}</div>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'This didn’t load', compact }) {
  return (
    <EmptyState
      compact={compact}
      title={title}
      icon={<span className="error-glyph">!</span>}
      action={onRetry && <Button variant="ghost" onClick={() => onRetry()}>Try again</Button>}
    >
      {error?.message || 'Something went wrong on the way. Try again in a moment.'}
    </EmptyState>
  );
}
