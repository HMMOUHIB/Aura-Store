<?php
// Sign in moved into the store app (/signin); this old address forwards there.
require __DIR__ . '/../api/lib/legacy.php';
legacy_redirect('signin');
