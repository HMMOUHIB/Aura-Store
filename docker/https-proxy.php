<?php
// Render ends TLS at its proxy and forwards plain HTTP. When the visitor's connection was HTTPS,
// say so to PHP, so session cookies are marked Secure (index.php and api/lib/bootstrap.php check HTTPS).
if (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') {
    $_SERVER['HTTPS'] = 'on';
}
