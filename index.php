<?php
/* =====================================================================
   AURA STORE — app shell.
   Every storefront and admin route (/, /shop, /product/…, /admin/…)
   lands here (see .htaccess) and gets the React app built into dist/.
   The data comes from the JSON API in api/.
   ===================================================================== */

$base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/') . '/';
$html = @file_get_contents(__DIR__ . '/dist/index.html');

if ($html === false) {
    http_response_code(503);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><meta charset="utf-8"><title>Aura Store</title>'
        . '<body style="background:#0a0a0b;color:#e9e7e2;font:16px/1.6 system-ui;padding:48px">'
        . '<h1 style="font-weight:600">The storefront hasn’t been built yet</h1>'
        . '<p>Run <code>npm install</code> then <code>npm run build</code> in the project folder, and reload.</p>';
    exit;
}

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS'])]);
    session_start();
}
// what the header needs for its first paint; api/session.php confirms it right after
$boot = [
    'base' => $base,
    'user' => isset($_SESSION['user_id']) ? [
        'id' => (int)$_SESSION['user_id'],
        'name' => (string)($_SESSION['user_name'] ?? ''),
        'role' => (string)($_SESSION['user_role'] ?? 'user'),
    ] : null,
];
session_write_close();

$html = str_replace(['"./assets/', '"/assets/'], '"' . $base . 'dist/assets/', $html);
$html = str_replace('href="./favicon', 'href="' . $base . 'dist/favicon', $html);
$script = '<script>window.__AURA__=' . json_encode($boot, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP) . '</script>';
$html = str_replace('</head>', $script . "\n</head>", $html);

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
echo $html;
