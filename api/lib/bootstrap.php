<?php
/* =====================================================================
   AURA STORE — JSON API bootstrap
   Every endpoint in api/ starts with: require __DIR__ . '/lib/bootstrap.php';
   Gives: env(), db(), session + CSRF, JSON in/out, auth guards.
   ===================================================================== */

declare(strict_types=1);

const AURA_ROOT = __DIR__ . '/../..';

/* ── .env ─────────────────────────────────────────────────────────── */
function load_env(string $file): void
{
    if (!is_readable($file)) return;
    foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#' || !str_contains($line, '=')) continue;
        [$k, $v] = array_map('trim', explode('=', $line, 2));
        if ($v !== '' && ($v[0] === '"' || $v[0] === "'") && substr($v, -1) === $v[0]) $v = substr($v, 1, -1);
        if (getenv($k) === false) putenv("$k=$v"); // a real environment variable wins over the file
    }
}
load_env(AURA_ROOT . '/.env');

function env(string $key, ?string $default = null): ?string
{
    $v = getenv($key);
    return ($v === false || $v === '') ? $default : $v;
}

date_default_timezone_set(env('APP_TIMEZONE', 'Africa/Tunis'));

/* ── errors never leak to the client ─────────────────────────────── */
ini_set('display_errors', '0');
set_exception_handler(function (Throwable $e) {
    error_log('[aura api] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    if (!headers_sent()) json_out(['ok' => false, 'error' => 'Something went wrong on our side. Try again in a moment.'], 500);
    exit;
});

/* ── database ────────────────────────────────────────────────────── */
function db(): PDO
{
    static $pdo = null;
    if ($pdo) return $pdo;
    $host = env('DB_HOST', 'localhost');
    $port = env('DB_PORT', '3306');
    $name = env('DB_NAME', 'aura_store');
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    // a hosted database (Aiven) is reached over verified TLS: DB_SSL_CA is its CA file, or the PEM text itself
    if ($ca = env('DB_SSL_CA')) {
        if (str_starts_with(ltrim($ca), '-----BEGIN')) {
            $file = sys_get_temp_dir() . '/aura-db-ca.pem';
            if (!is_file($file) || file_get_contents($file) !== $ca) file_put_contents($file, $ca);
            $ca = $file;
        }
        // the container start script copies a root-only secret file here for the www-data workers
        if (!is_readable($ca) && is_readable('/usr/local/etc/aura-db-ca.pem')) $ca = '/usr/local/etc/aura-db-ca.pem';
        if (!is_readable($ca)) error_log('[aura api] database: CA file not readable: ' . $ca);
        $options[PDO::MYSQL_ATTR_SSL_CA] = $ca;
        $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = true;
    }
    try {
        $pdo = new PDO("mysql:host=$host;port=$port;dbname=$name;charset=utf8mb4", env('DB_USER', 'root'), env('DB_PASSWORD', ''), $options);
    } catch (PDOException $e) {
        error_log('[aura api] database: ' . $e->getMessage());
        json_out(['ok' => false, 'error' => 'The store database is offline. Start MySQL and try again.', 'code' => 'db_offline'], 503);
    }
    $offset = (new DateTime())->format('P');
    $pdo->exec("SET time_zone = '$offset', SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION'");
    require_once __DIR__ . '/schema.php';
    schema_migrate($pdo);
    return $pdo;
}

function q(string $sql, array $params = []): PDOStatement
{
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}

/* ── session ─────────────────────────────────────────────────────── */
if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS'])]);
    session_start();
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
    return $_SESSION['csrf'];
}

/* ── JSON in / out ───────────────────────────────────────────────── */
function json_out(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION);
    exit;
}

function ok(array $data = []): never { json_out(['ok' => true] + $data); }

function fail(string $message, int $status = 400, ?string $code = null, array $extra = []): never
{
    json_out(['ok' => false, 'error' => $message] + ($code ? ['code' => $code] : []) + $extra, $status);
}

function body(): array
{
    static $body = null;
    if ($body !== null) return $body;
    $raw = file_get_contents('php://input') ?: '';
    $body = json_decode($raw, true);
    return $body = is_array($body) ? $body : [];
}

function input(string $key, $default = null) { return body()[$key] ?? $_GET[$key] ?? $default; }

function str_in(string $key, int $max = 255): string { return mb_substr(trim((string)input($key, '')), 0, $max); }

function method(): string { return $_SERVER['REQUEST_METHOD'] ?? 'GET'; }

function action(): string { return (string)($_GET['action'] ?? body()['action'] ?? ''); }

/** State-changing calls must be POST with a JSON body and the session's CSRF token in a header. */
function require_post(): void
{
    if (method() !== 'POST') fail('Use POST for this action.', 405);
    $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($sent) || !hash_equals(csrf_token(), $sent)) fail('Your session expired. Refresh the page and try again.', 419, 'csrf');
}

/* ── auth ────────────────────────────────────────────────────────── */
/** The one manager (STORE_MANAGER_EMAIL). Every other account is a buyer, whatever the database says. */
function manager_email(): string
{
    return strtolower(trim((string)env('STORE_MANAGER_EMAIL', '')));
}

function role_for(string $email): string
{
    return manager_email() !== '' && strtolower(trim($email)) === manager_email() ? 'admin' : 'user';
}

function current_user(): ?array
{
    static $user = false;
    if ($user !== false) return $user;
    $id = (int)($_SESSION['user_id'] ?? 0);
    if (!$id) return $user = null;
    $u = q('SELECT id, name, email, role, status, city, country, created_at FROM users WHERE id = ?', [$id])->fetch();
    if (!$u || $u['status'] === 'blocked') { // deleted or blocked since signing in
        session_regenerate_id(true);
        unset($_SESSION['user_id'], $_SESSION['user_name'], $_SESSION['user_email'], $_SESSION['user_role']);
        return $user = null;
    }
    $role = role_for($u['email']);
    if ($u['role'] !== $role) { // keep the stored role in line with the manager setting
        q('UPDATE users SET role = ? WHERE id = ?', [$role, $u['id']]);
        $u['role'] = $role;
    }
    $_SESSION['user_role'] = $role;
    return $user = $u;
}

function require_user(): array
{
    return current_user() ?? fail('Sign in to continue.', 401, 'auth');
}

function require_admin(): array
{
    $u = require_user();
    if ($u['role'] !== 'admin') fail('This area is for the store team.', 403, 'forbidden');
    return $u;
}

/** Same session keys the original pages and the chatbot read. */
function sign_in(array $u): void
{
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$u['id'];
    $_SESSION['user_name'] = $u['name'];
    $_SESSION['user_email'] = $u['email'];
    $_SESSION['user_role'] = role_for($u['email']);
    unset($_SESSION['csrf']);
    q('UPDATE users SET last_login_at = NOW() WHERE id = ?', [$u['id']]);
}

function public_user(?array $u): ?array
{
    if (!$u) return null;
    return ['id' => (int)$u['id'], 'name' => $u['name'], 'email' => $u['email'], 'role' => $u['role'], 'city' => $u['city'] ?? null, 'country' => $u['country'] ?? null];
}

function log_admin(string $action, string $details = ''): void
{
    $u = current_user();
    q('INSERT INTO activity_logs (admin_id, action, details) VALUES (?, ?, ?)', [(int)($u['id'] ?? 0), $action, $details]);
}

/** "Name <email>" for activity log lines, so entries stay readable after the account changes. */
function customer_label(int $id): string
{
    $u = q('SELECT name, email FROM users WHERE id = ?', [$id])->fetch();
    return $u ? "{$u['name']} <{$u['email']}>" : "User #$id";
}

function notify(?int $userId, string $title, string $message): void
{
    q('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)', [$userId, $title, $message]);
}

/** Messages a person sees: their own, plus broadcasts sent since they joined. */
const INBOX_WHERE = "(n.user_id = :uid OR (n.user_id IS NULL AND n.created_at >= (SELECT created_at FROM users WHERE id = :uid2)))";

function unread_count(int $uid): int
{
    return (int)q('SELECT COUNT(*) FROM notifications n
        LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = :uid3
        WHERE ' . INBOX_WHERE . ' AND ((n.user_id IS NOT NULL AND n.is_read = 0) OR (n.user_id IS NULL AND r.user_id IS NULL))',
        ['uid' => $uid, 'uid2' => $uid, 'uid3' => $uid])->fetchColumn();
}

/* ── store settings (key/value) ──────────────────────────────────── */
function settings(): array
{
    static $s = null;
    if ($s !== null) return $s;
    $defaults = [
        'shipping_fee' => '8',
        'free_shipping_threshold' => '150',
        'low_stock_threshold' => '10',
        'currency' => 'EUR',
        'store_email' => 'studio@aurastore.example',
    ];
    $rows = q('SELECT `key`, `value` FROM settings')->fetchAll(PDO::FETCH_KEY_PAIR);
    return $s = array_merge($defaults, $rows);
}

function public_settings(): array
{
    $s = settings();
    return [
        'currency' => $s['currency'],
        'shippingFee' => (float)$s['shipping_fee'],
        'freeShippingThreshold' => (float)$s['free_shipping_threshold'],
        'lowStockThreshold' => (int)$s['low_stock_threshold'],
        'storeEmail' => $s['store_email'],
    ];
}

function money(float $v): string { return '€' . number_format($v, 2); }
