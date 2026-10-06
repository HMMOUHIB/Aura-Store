import { useEffect, useRef, useState } from 'react';
import { m, useInView, useReducedMotion, animate, useMotionValue, useSpring } from 'motion/react';
import { dur, ease } from './tokens.js';

const VIEW = { once: true, margin: '0px 0px -12% 0px' };

/** Fades and lifts its content into place the first time it scrolls into view. */
export function Reveal({ as = 'div', delay = 0, y = 24, className, children, ...rest }) {
  const Tag = m[as] || m.div;
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEW}
      transition={{ duration: dur.cine, ease: ease.out, delay }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Editorial headline: each line rises out of a mask. Pass lines as an array (or a string with \n).
 * Screen readers get the whole text once.
 */
export function LineReveal({ lines, as = 'h2', className, delay = 0, step = 0.09, inView = true }) {
  const list = Array.isArray(lines) ? lines : String(lines).split('\n');
  const Tag = as;
  const ref = useRef(null);
  const seen = useInView(ref, VIEW);
  const show = inView ? seen : true;
  // plain-text lines become the accessible name; mixed markup is hidden and the caller provides the text
  const plain = list.every((l) => typeof l === 'string');
  return (
    <Tag ref={ref} className={className} aria-hidden={plain ? undefined : true}>
      {plain && <span className="sr-only">{list.join(' ')}</span>}
      {list.map((line, i) => (
        <span key={i} className="line-mask" aria-hidden="true">
          <m.span
            className="line-inner"
            initial={{ y: '108%' }}
            animate={show ? { y: '0%' } : { y: '108%' }}
            transition={{ duration: dur.cine + 0.15, ease: ease.out, delay: delay + i * step }}
          >
            {line}
          </m.span>
        </span>
      ))}
    </Tag>
  );
}

/** Image wipe: the frame opens from the bottom edge, the picture settles from a slight zoom. */
export function ImageReveal({ className, children, delay = 0, from = 'bottom' }) {
  const reduce = useReducedMotion();
  const closed = { bottom: 'inset(100% 0% 0% 0%)', left: 'inset(0% 100% 0% 0%)', right: 'inset(0% 0% 0% 100%)' }[from];
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <m.div
      className={className}
      initial={{ clipPath: closed }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      viewport={VIEW}
      transition={{ duration: dur.cine + 0.2, ease: ease.inOut, delay }}
    >
      <m.div
        style={{ height: '100%' }}
        initial={{ scale: 1.12 }}
        whileInView={{ scale: 1 }}
        viewport={VIEW}
        transition={{ duration: 1.4, ease: ease.out, delay }}
      >
        {children}
      </m.div>
    </m.div>
  );
}

/** Counts up to `value` when it scrolls into view; re-animates smoothly when the value changes. */
export function Counter({ value, format = (v) => Math.round(v).toLocaleString('en-IE'), duration = 1.1, className }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const from = useRef(0);
  const [shown, setShown] = useState(reduce ? value : 0);
  useEffect(() => {
    if (!inView) return;
    if (reduce) { setShown(value); return; }
    const controls = animate(from.current, value, {
      duration,
      ease: ease.out,
      onUpdate: (v) => setShown(v),
    });
    from.current = value;
    return () => controls.stop();
  }, [inView, value, duration, reduce]);
  return <span ref={ref} className={className}>{format(shown)}</span>;
}

/** Buttons that lean a few pixels towards the pointer. Only on devices with a fine pointer. */
export function Magnetic({ children, strength = 0.22, className }) {
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 300, damping: 22 });
  const sy = useSpring(y, { stiffness: 300, damping: 22 });
  const [fine, setFine] = useState(false);
  useEffect(() => { setFine(window.matchMedia('(pointer: fine)').matches); }, []);
  if (!fine) return <span className={className}>{children}</span>;
  return (
    <m.span
      ref={ref}
      className={className}
      style={{ x: sx, y: sy, display: 'inline-flex' }}
      onPointerMove={(e) => {
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => { x.set(0); y.set(0); }}
    >
      {children}
    </m.span>
  );
}

