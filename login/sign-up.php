<?php
// Create an account moved into the store app (/signup); this old address forwards there.
require __DIR__ . '/../api/lib/legacy.php';
legacy_redirect('signup');
