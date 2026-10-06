import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { post } from '../../lib/api.js';
import { useTitle } from '../../hooks/index.js';
import { useSession } from '../../state/session.jsx';
import { useUI } from '../../state/ui.jsx';
import { Button, Field, Input, Select } from '../../components/ui/index.jsx';
import { PasswordInput, StrengthMeter } from '../../components/auth/AuthForms.jsx';
import { SHIP_COUNTRIES } from '../../content/shipping.js';

export default function Settings() {
  useTitle('Account settings');
  const { user, setSession } = useSession();
  const ui = useUI();
  const [p, setP] = useState({ name: user.name, email: user.email, city: user.city || '', country: user.country || '' });
  const [pw, setPw] = useState({ current: '', next: '', again: '' });
  const [pwError, setPwError] = useState(null);

  const profile = useMutation({
    mutationFn: () => post('account.php', { action: 'profile', ...p }),
    onSuccess: (r) => { setSession({ user: r.user }); ui.toast({ title: 'Details saved' }); },
  });
  const password = useMutation({
    mutationFn: () => post('account.php', { action: 'password', current: pw.current, new: pw.next }),
    onSuccess: () => { setPw({ current: '', next: '', again: '' }); ui.toast({ title: 'Password updated' }); },
    onError: (e) => setPwError(e.message),
  });
  const set = (k) => (e) => setP((x) => ({ ...x, [k]: e.target.value }));

  return (
    <div>
      <header className="acc-head"><p className="meta">Account</p><h1 className="h1">Settings</h1></header>
      <div className="acc-settings">
        <form className="acc-card stack" style={{ '--stack': '18px' }} onSubmit={(e) => { e.preventDefault(); profile.mutate(); }}>
          <h2 className="h3">Your details</h2>
          <Field label="Full name" htmlFor="st-name" error={profile.error?.field === 'name' ? profile.error.message : null}><Input id="st-name" autoComplete="name" value={p.name} onChange={set('name')} required /></Field>
          <Field label="Email" htmlFor="st-email" error={profile.error?.field === 'email' ? profile.error.message : null}><Input id="st-email" type="email" autoComplete="email" value={p.email} onChange={set('email')} required /></Field>
          <div className="co-fields">
            <Field label="City" htmlFor="st-city" optional><Input id="st-city" autoComplete="address-level2" value={p.city} onChange={set('city')} /></Field>
            <Field label="Country" htmlFor="st-country" optional>
              <Select id="st-country" value={p.country} onChange={set('country')}><option value="">Choose…</option>{SHIP_COUNTRIES.map((c) => <option key={c}>{c}</option>)}</Select>
            </Field>
          </div>
          {profile.error && !profile.error.field && <p className="form-error" role="alert">{profile.error.message}</p>}
          <div><Button type="submit" loading={profile.isPending}>Save details</Button></div>
        </form>

        <form className="acc-card stack" style={{ '--stack': '18px' }} onSubmit={(e) => {
          e.preventDefault();
          setPwError(null);
          if (pw.next !== pw.again) { setPwError('The two new passwords are different.'); return; }
          password.mutate();
        }}>
          <h2 className="h3">Password</h2>
          <Field label="Current password" htmlFor="st-cur"><PasswordInput id="st-cur" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required /></Field>
          <Field label="New password" htmlFor="st-new" hint="At least 8 characters."><PasswordInput id="st-new" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required /><StrengthMeter value={pw.next} /></Field>
          <Field label="Repeat the new password" htmlFor="st-again"><PasswordInput id="st-again" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} required /></Field>
          {pwError && <p className="form-error" role="alert">{pwError}</p>}
          <div><Button type="submit" loading={password.isPending} disabled={pw.next.length < 8}>Update password</Button></div>
        </form>
      </div>
    </div>
  );
}
