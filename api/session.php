<?php
/* GET api/session.php — who is signed in, the CSRF token and the store settings the storefront needs. */
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/mailer.php';

$user = current_user();
ok([
    'user' => public_user($user),
    'unread' => $user ? unread_count((int)$user['id']) : 0,
    'csrf' => csrf_token(),
    'settings' => public_settings(),
    'mailEnabled' => mail_enabled(),
]);
