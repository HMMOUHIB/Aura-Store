import { Navigate, useLocation } from 'react-router-dom';
import { Link, useNavigate } from '../../lib/nav.jsx';
import { useSession } from '../../state/session.jsx';
import { useTitle } from '../../hooks/index.js';
import { SignUpForm, useNextPath } from '../../components/auth/AuthForms.jsx';
import AuthShell from './AuthShell.jsx';

export default function SignUp() {
  useTitle('Create an account');
  const { user } = useSession();
  const { search } = useLocation();
  const next = useNextPath(search);
  const navigate = useNavigate();
  if (user) return <Navigate to={next || '/account'} replace />;
  return (
    <AuthShell
      title="Create an account"
      poster={['Join', 'the drop.']}
      image="public/images/products/afterdark-leather-jacket-1"
      foot={<>Already have one? <Link to={`/signin${search}`} className="link-btn">Sign in</Link></>}
    >
      <ul className="auth-perks body-sm muted">
        <li>Hear about each drop a day before it goes live</li>
        <li>Follow every order from the studio to your door</li>
        <li>Keep saved pieces on every device</li>
      </ul>
      <SignUpForm onDone={() => navigate(next || '/account', { replace: true, state: { welcome: true } })} />
    </AuthShell>
  );
}
