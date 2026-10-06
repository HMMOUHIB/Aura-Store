<?php
/* Page addresses from before the rebuild (login/register.php, admindashboard/orders.php …).
   Those screens now live in the store app; these redirects keep bookmarks and old links working. */

function legacy_redirect(string $route, int $depth = 1): never
{
    $dir = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/'));
    for ($i = 0; $i < $depth; $i++) $dir = str_replace('\\', '/', dirname($dir));
    $base = rtrim($dir, '/') . '/';
    header('Location: ' . $base . ltrim($route, '/'), true, 302);
    exit;
}
