<?php
/* =====================================================================
   POST api/auth.php  { action, … }
   login · logout · register · register_verify · register_resend
   reset_request · reset_verify · reset_complete
   Email verification and password reset by code were built by Hamzaoui Mouhib
   (originally login/sign-up.php and RESET_PASS/*): a six-digit code by email,
   valid 10 minutes, the pending step held in the session. Same flow, now as JSON
   for the storefront; the email template is his (api/lib/mailer.php).
   ===================================================================== */
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mailer.php';

require_post();

const CODE_TTL = 600;
const MAX_CODE_TRIES = 5;

switch (action()) {

    case 'login':
        throttle('login', 8, 300);
        $email = strtolower(str_in('email', 150));
        $password = (string)input('password', '');
        if ($email === '' || $password === '') fail('Enter your email and password.');
        $u = q('SELECT * FROM users WHERE email = ?', [$email])->fetch();
        if (!$u || !password_verify($password, $u['password'])) {
            hit('login');
            fail('That email and password don’t match an account.', 401, 'credentials');
        }
        if ($u['status'] === 'blocked') fail('This account is blocked. Write to the store if you think that’s a mistake.', 403, 'blocked');
        if (password_needs_rehash($u['password'], PASSWORD_DEFAULT)) {
            q('UPDATE users SET password = ? WHERE id = ?', [password_hash($password, PASSWORD_DEFAULT), $u['id']]);
        }
        clear_hits('login');
        sign_in($u);
        ok(['user' => public_user($u), 'csrf' => csrf_token(), 'unread' => unread_count((int)$u['id'])]);

    case 'logout':
        $_SESSION = [];
        session_regenerate_id(true);
        ok(['csrf' => csrf_token()]);

    case 'register':
        throttle('register', 6, 600);
        $name = str_in('name', 100);
        $email = strtolower(str_in('email', 150));
        $password = (string)input('password', '');
        if (mb_strlen($name) < 2) fail('Tell us your name.', 422, null, ['field' => 'name']);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('That email address doesn’t look right.', 422, null, ['field' => 'email']);
        if (strlen($password) < 8) fail('Use at least 8 characters for the password.', 422, null, ['field' => 'password']);
        if (q('SELECT 1 FROM users WHERE email = ?', [$email])->fetchColumn()) {
            fail('There’s already an account with this email. Sign in instead.', 409, 'exists', ['field' => 'email']);
        }
        $hash = password_hash($password, PASSWORD_DEFAULT);

        if (!mail_enabled()) { // no SMTP configured: create the account straight away
            $u = create_user($name, $email, $hash);
            sign_in($u);
            ok(['step' => 'done', 'user' => public_user($u), 'csrf' => csrf_token(), 'unread' => 0]);
        }

        $code = new_code();
        $_SESSION['verify_pending'] = ['name' => $name, 'email' => $email, 'password' => $hash, 'code' => $code, 'expires' => time() + CODE_TTL, 'tries' => 0];
        hit('register');
        if (!send_code_email($email, $name, $code, 'verify')) {
            unset($_SESSION['verify_pending']);
            fail('We couldn’t send the code to that address. Check it and try again.', 502, 'mail');
        }
        ok(['step' => 'verify', 'email' => $email, 'expires' => $_SESSION['verify_pending']['expires']]);

    case 'register_resend':
        $p = $_SESSION['verify_pending'] ?? null;
        if (!$p) fail('Start again: your sign-up details expired.', 410, 'expired');
        throttle('resend', 4, 600);
        hit('resend');
        $p['code'] = new_code();
        $p['expires'] = time() + CODE_TTL;
        $p['tries'] = 0;
        $_SESSION['verify_pending'] = $p;
        if (!send_code_email($p['email'], $p['name'], $p['code'], 'verify')) fail('We couldn’t send a new code. Try again in a moment.', 502, 'mail');
        ok(['expires' => $p['expires']]);

    case 'register_verify':
        $p = $_SESSION['verify_pending'] ?? null;
        if (!$p) fail('Start again: your sign-up details expired.', 410, 'expired');
        check_code($p, 'verify_pending');
        if (q('SELECT 1 FROM users WHERE email = ?', [$p['email']])->fetchColumn()) {
            unset($_SESSION['verify_pending']);
            fail('This email was registered in the meantime. Sign in instead.', 409, 'exists');
        }
        $u = create_user($p['name'], $p['email'], $p['password']);
        unset($_SESSION['verify_pending']);
        sign_in($u);
        ok(['user' => public_user($u), 'csrf' => csrf_token(), 'unread' => 0]);

    case 'reset_request':
        if (!mail_enabled()) fail('Password reset by email isn’t switched on for this store. Contact the store team.', 503, 'mail_disabled');
        throttle('reset', 5, 900);
        $email = strtolower(str_in('email', 150));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('That email address doesn’t look right.', 422);
        hit('reset');
        $u = q('SELECT id, name FROM users WHERE email = ?', [$email])->fetch();
        $code = new_code();
        $_SESSION['reset'] = ['email' => $email, 'code' => $code, 'expires' => time() + CODE_TTL, 'tries' => 0, 'verified' => false, 'exists' => (bool)$u];
        // the reply is the same whether or not an account exists, so the form can't be used to probe emails
        if ($u && !send_code_email($email, $u['name'], $code, 'reset')) fail('We couldn’t send the email right now. Try again in a moment.', 502, 'mail');
        ok(['email' => $email, 'expires' => $_SESSION['reset']['expires']]);

    case 'reset_verify':
        $r = $_SESSION['reset'] ?? null;
        if (!$r) fail('Ask for a new code: this one expired.', 410, 'expired');
        if (!$r['exists']) { // no account: behave like a wrong code
            $_SESSION['reset']['tries']++;
            fail('That code isn’t right. Check the email and try again.', 422, 'code');
        }
        check_code($r, 'reset');
        $_SESSION['reset']['verified'] = true;
        ok();

    case 'reset_complete':
        $r = $_SESSION['reset'] ?? null;
        if (!$r || empty($r['verified'])) fail('Enter the code from the email first.', 409, 'unverified');
        $password = (string)input('password', '');
        if (strlen($password) < 8) fail('Use at least 8 characters.', 422, null, ['field' => 'password']);
        q('UPDATE users SET password = ? WHERE email = ?', [password_hash($password, PASSWORD_DEFAULT), $r['email']]);
        unset($_SESSION['reset']);
        ok();

    default:
        fail('Unknown action.', 404);
}

function create_user(string $name, string $email, string $hash): array
{
    q("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'user')", [$name, $email, $hash]);
    $id = (int)db()->lastInsertId();
    notify($id, 'Welcome to Aura Store', 'Your account is ready. Orders, messages from the studio and your saved pieces all live here.');
    return q('SELECT * FROM users WHERE id = ?', [$id])->fetch();
}

function new_code(): string { return str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT); }

/** Validates the code held in $_SESSION[$key]; wrong attempts are counted and capped. */
function check_code(array $p, string $key): void
{
    $code = preg_replace('/\D/', '', (string)input('code', ''));
    if (time() > $p['expires']) { unset($_SESSION[$key]); fail('That code has expired. Ask for a new one.', 410, 'expired'); }
    if ($p['tries'] >= MAX_CODE_TRIES) { unset($_SESSION[$key]); fail('Too many wrong codes. Ask for a new one.', 429, 'too_many'); }
    if (!hash_equals($p['code'], $code)) {
        $_SESSION[$key]['tries'] = $p['tries'] + 1;
        fail('That code isn’t right. Check the email and try again.', 422, 'code');
    }
}

/* ── simple per-session rate limiting ── */
function throttle(string $key, int $max, int $window): void
{
    $h = array_filter($_SESSION['hits'][$key] ?? [], fn($t) => $t > time() - $window);
    $_SESSION['hits'][$key] = $h;
    if (count($h) >= $max) {
        $wait = (int)ceil((min($h) + $window - time()) / 60);
        fail("Too many attempts. Try again in $wait min.", 429, 'throttled');
    }
}
function hit(string $key): void { $_SESSION['hits'][$key][] = time(); }
function clear_hits(string $key): void { unset($_SESSION['hits'][$key]); }
