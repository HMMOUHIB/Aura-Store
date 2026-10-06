<?php
// Customer account moved into the store app (/account); this old address forwards there.
require __DIR__ . '/../api/lib/legacy.php';
legacy_redirect('account');
