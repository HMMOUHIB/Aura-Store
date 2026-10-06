import { useState } from 'react';
import { Link, useNavigate } from '../../lib/nav.jsx';
import { post } from '../../lib/api.js';
import { useSession } from '../../state/session.jsx';
import { useUI } from '../../state/ui.jsx';
import { useTitle } from '../../hooks/index.js';
import { Button, Field, Input } from '../../components/ui/index.jsx';
import { CodeStep, PasswordInput, StrengthMeter } from '../../components/auth/AuthForms.jsx';
import AuthShell from './AuthShell.jsx';

/** Email → six-digit code → new password, the same three steps as before. */
export default function Reset() {
  useTitle('Reset your password');
  const { mailEnabled } = useSession();
  const ui = useUI();
  const navigate = useNavigate();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [expires, setExpires] = useState(0);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setBusy(true); setError(null);
    try { await fn(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Reset your password" poster={['Back', 'in.']} image="public/images/products/monolith-cloud-puffer-1"
      foot={<>Remembered it? <Link to="/signin" className="link-btn">Sign in</Link></>}>
      {!mailEnabled ? (
        <p className="muted">Password reset by email isn’t switched on for this store yet. Write to the studio and we’ll help you back in.</p>
      ) : step === 'email' ? (
        <form className="auth-form" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await post('auth.php', { action: 'reset_request', email }); setExpires(r.expires); setStep('code'); }); }}>
          <p className="muted auth-intro">Enter your account’s email. If it matches an account, we’ll send a six-digit code.</p>
          <Field label="Email" htmlFor="rs-email"><Input id="rs-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></Field>
          {error && <p className="form-error" role="alert">{error}</p>}
          <Button type="submit" size="lg" block loading={busy}>Send the code</Button>
        </form>
      ) : step === 'code' ? (
        <CodeStep
          email={email}
          expires={expires}
          onBack={() => setStep('email')}
          onResend={async () => { const r = await post('auth.php', { action: 'reset_request', email }); setExpires(r.expires); }}
          onSubmit={async (code) => { await post('auth.php', { action: 'reset_verify', code }); setStep('password'); }}
        />
      ) : (
        <form className="auth-form" onSubmit={(e) => {
          e.preventDefault();
          if (pw !== pw2) { setError('The two passwords are different.'); return; }
          run(async () => {
            await post('auth.php', { action: 'reset_complete', password: pw });
            ui.toast({ title: 'Password changed', message: 'Sign in with the new one.' });
            navigate('/signin', { replace: true });
          });
        }}>
          <p className="muted auth-intro">Choose a new password for <b>{email}</b>.</p>
          <Field label="New password" htmlFor="rs-pw"><PasswordInput id="rs-pw" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" required /><StrengthMeter value={pw} /></Field>
          <Field label="Repeat it" htmlFor="rs-pw2"><PasswordInput id="rs-pw2" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" required /></Field>
          {error && <p className="form-error" role="alert">{error}</p>}
          <Button type="submit" size="lg" block loading={busy} disabled={pw.length < 8}>Save the new password</Button>
        </form>
      )}
    </AuthShell>
  );
}
