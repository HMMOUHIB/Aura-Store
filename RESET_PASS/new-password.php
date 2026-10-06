<?php
// Password reset moved into the store app (/reset); this old address forwards there.
require __DIR__ . '/../api/lib/legacy.php';
legacy_redirect('reset');
