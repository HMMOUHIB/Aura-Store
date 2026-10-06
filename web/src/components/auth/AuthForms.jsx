import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '../../lib/nav.jsx';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff } from 'lucide-react';
import { post } from '../../lib/api.js';
import { useSession } from '../../state/session.jsx';
import { Button, Field, Input } from '../ui/index.jsx';
import { cx } from '../../lib/format.js';

export function PasswordInput({ id, value, onChange, autoComplete = 'current-password', invalid, ...rest }) {
  const [show, setShow] = useState(false);
  return (
    <span className="pw-wrap">
      <Input id={id} type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} invalid={invalid} {...rest} />
      <button type="button" className="pw-toggle" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </span>
  );
}

export function strength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s);
}

export function StrengthMeter({ value }) {
  const s = strength(value);
  const label = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'][value.length < 8 ? 0 : s];
  return (
    <div className="strength" aria-live="polite">
      <div className="strength-bars" aria-hidden="true">{[1, 2, 3, 4].map((i) => <span key={i} className={cx(value && i <= (value.length < 8 ? 1 : s) && `is-on s${value.length < 8 ? 0 : s}`)} />)}</div>
      {value && <span className="meta">{label}</span>}
    </div>
  );
}

/** After any successful sign-in: store the session and refresh account data. */
function useOnSignedIn() {
  const { setSession } = useSession();
  const qc = useQueryClient();
  return (r) => {
    setSession({ user: r.user, csrf: r.csrf, unread: r.unread || 0 });
    qc.invalidateQueries({ queryKey: ['account'] });
    qc.invalidateQueries({ queryKey: ['product'] });
  };
}

export function SignInForm({ onDone, compact }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const signedIn = useOnSignedIn();
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await post('auth.php', { action: 'login', email, password });
      signedIn(r);
      onDone?.(r.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <Field label="Email" htmlFor="si-email"><Input id="si-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required invalid={!!error} /></Field>
      <Field label={<span className="spread" style={{ width: '100%' }}><span>Password</span>{!compact && <Link to="/reset" className="link-btn body-sm">Forgot it?</Link>}</span>} htmlFor="si-pw">
        <PasswordInput id="si-pw" value={password} onChange={(e) => setPassword(e.target.value)} required invalid={!!error} />
      </Field>
      {error && <p className="form-error" role="alert">{error}</p>}
      <Button type="submit" variant="primary" size="lg" block loading={busy}>Sign in</Button>
    </form>
  );
}

/** Create an account. If the store sends codes by email, a second step asks for the six digits. */
export function SignUpForm({ onDone }) {
  const { mailEnabled } = useSession();
  const [step, setStep] = useState('details');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [field, setField] = useState(null);
  const [busy, setBusy] = useState(false);
  const [expires, setExpires] = useState(0);
  const signedIn = useOnSignedIn();
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null); setField(null);
    try {
      const r = await post('auth.php', { action: 'register', ...form });
      if (r.step === 'verify') { setStep('verify'); setExpires(r.expires); }
      else { signedIn(r); onDone?.(r.user); }
    } catch (err) {
      setError(err.message); setField(err.field);
    } finally {
      setBusy(false);
    }
  };

  if (step === 'verify') {
    return (
      <CodeStep
        email={form.email}
        expires={expires}
        onBack={() => setStep('details')}
        onResend={async () => { const r = await post('auth.php', { action: 'register_resend' }); setExpires(r.expires); }}
        onSubmit={async (code) => { const r = await post('auth.php', { action: 'register_verify', code }); signedIn(r); onDone?.(r.user); }}
        submitLabel="Verify and create account"
      />
    );
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <Field label="Full name" htmlFor="su-name" error={field === 'name' ? error : null}><Input id="su-name" autoComplete="name" value={form.name} onChange={set('name')} required invalid={field === 'name'} /></Field>
      <Field label="Email" htmlFor="su-email" error={field === 'email' ? error : null}><Input id="su-email" type="email" autoComplete="email" value={form.email} onChange={set('email')} required invalid={field === 'email'} /></Field>
      <Field label="Password" htmlFor="su-pw" error={field === 'password' ? error : null} hint="At least 8 characters. Length beats symbols.">
        <PasswordInput id="su-pw" value={form.password} onChange={set('password')} autoComplete="new-password" required invalid={field === 'password'} />
        <StrengthMeter value={form.password} />
      </Field>
      {error && !field && <p className="form-error" role="alert">{error}</p>}
      <Button type="submit" variant="primary" size="lg" block loading={busy}>{mailEnabled ? 'Send me a code' : 'Create account'}</Button>
      {mailEnabled && <p className="body-sm dim">We’ll email a six-digit code to confirm the address before the account is created.</p>}
    </form>
  );
}

/** Six boxes for the emailed code: typing moves forward, backspace moves back, pasting fills all six. */
export function CodeStep({ email, expires, onSubmit, onResend, onBack, submitLabel = 'Continue' }) {
  const [digits, setDigits] = useState(Array(6).fill(''));
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(() => Math.max(0, expires - Math.floor(Date.now() / 1000)));
  const [resent, setResent] = useState(false);
  const refs = useRef([]);
  const code = digits.join('');

  useEffect(() => {
    setLeft(Math.max(0, expires - Math.floor(Date.now() / 1000)));
    const t = setInterval(() => setLeft(Math.max(0, expires - Math.floor(Date.now() / 1000))), 1000);
    return () => clearInterval(t);
  }, [expires]);
  useEffect(() => { refs.current[0]?.focus(); }, []);

  const put = (i, v) => {
    const clean = v.replace(/\D/g, '');
    if (clean.length > 1) {
      const next = clean.slice(0, 6).split('');
      setDigits([...next, ...Array(6 - next.length).fill('')]);
      refs.current[Math.min(5, next.length)]?.focus();
      return;
    }
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < 5) refs.current[i + 1]?.focus();
  };

  const submit = async (e) => {
    e?.preventDefault();
    if (code.length !== 6) return;
    setBusy(true); setError(null);
    try { await onSubmit(code); } catch (err) { setError(err.message); setDigits(Array(6).fill('')); refs.current[0]?.focus(); } finally { setBusy(false); }
  };
  useEffect(() => { if (code.length === 6 && !busy) submit(); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  return (
    <form className="auth-form" onSubmit={submit}>
      <p className="muted">We sent a six-digit code to <b className="accent">{email}</b>. Check spam if it isn’t there.</p>
      <fieldset>
        <legend className="field-label">Code</legend>
        <div className="otp">
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => { refs.current[i] = el; }}
              className="otp-box num"
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              maxLength={6}
              value={d}
              aria-label={`Digit ${i + 1} of 6`}
              onChange={(e) => put(i, e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus(); }}
              onFocus={(e) => e.target.select()}
            />
          ))}
        </div>
      </fieldset>
      <div className="spread body-sm">
        <span className="muted">{left > 0 ? <>Code works for <b className="num">{mm}:{ss}</b></> : 'This code has expired.'}</span>
        {onResend && <button type="button" className="link-btn" disabled={resent} onClick={async () => { try { await onResend(); setResent(true); setError(null); setTimeout(() => setResent(false), 30000); } catch (err) { setError(err.message); } }}>{resent ? 'New code sent' : 'Send a new code'}</button>}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <Button type="submit" variant="primary" size="lg" block loading={busy} disabled={code.length !== 6}>{submitLabel}</Button>
      {onBack && <button type="button" className="link-btn body-sm" onClick={onBack}>Use a different email</button>}
    </form>
  );
}

export function useNextPath(search) {
  return useMemo(() => {
    const next = new URLSearchParams(search).get('next');
    return next && next.startsWith('/') && !next.startsWith('//') ? next : null;
  }, [search]);
}
