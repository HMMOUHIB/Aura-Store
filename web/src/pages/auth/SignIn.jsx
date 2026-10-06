import { Navigate, useLocation } from 'react-router-dom';
import { Link, useNavigate } from '../../lib/nav.jsx';
import { useSession } from '../../state/session.jsx';
import { useTitle } from '../../hooks/index.js';
import { SignInForm, useNextPath } from '../../components/auth/AuthForms.jsx';
import AuthShell from './AuthShell.jsx';

export default function SignIn() {
  useTitle('Sign in');
  const { user } = useSession();
  const { search } = useLocation();
  const next = useNextPath(search);
  const navigate = useNavigate();
  const dest = (u) => next || (u.role === 'admin' ? '/admin' : '/account');
  if (user) return <Navigate to={dest(user)} replace />;
  return (
    <AuthShell
      title="Sign in"
      poster={['Welcome', 'back.']}
      image="public/images/products/afterdark-signal-hoodie-1"
      foot={<>New to Aura? <Link to={`/signup${search}`} className="link-btn">Create an account</Link></>}
    >
      <p className="muted auth-intro">Orders, saved pieces and messages from the studio, all in one place.</p>
      <SignInForm onDone={(u) => navigate(dest(u), { replace: true })} />
    </AuthShell>
  );
}
