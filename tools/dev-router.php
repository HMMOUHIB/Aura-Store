<?php
/* =====================================================================
   Router for PHP's built-in server, mirroring .htaccess:
     php -S 127.0.0.1:8080 tools/dev-router.php      (run from the project root)
   Real files are served as they are, private folders are refused, and
   every other path goes to index.php (the React app shell).
   ===================================================================== */

$root = realpath(__DIR__ . '/..');
$path = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/');

if (preg_match('#^/(\.env|data/|api/lib/|tools/|config/|vendor/|web/|node_modules/|pages/|admindashboard/storage/)#i', $path)
    || preg_match('#^/uploads/.*\.(php|phtml|phar)$#i', $path)) {
    http_response_code(403);
    echo 'Forbidden';
    return true;
}

$file = realpath($root . $path);
if ($file && str_starts_with($file, $root) && is_file($file)) {
    return false; // the built-in server serves (or runs) the file itself
}
if ($file && is_dir($file) && is_file($file . DIRECTORY_SEPARATOR . 'index.php')) {
    return false;
}

$_SERVER['SCRIPT_NAME'] = '/index.php';
require $root . '/index.php';
return true;
