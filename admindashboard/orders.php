<?php
// Admin orders moved into the store app (/admin/orders); this old address forwards there.
require __DIR__ . '/../api/lib/legacy.php';
legacy_redirect('admin/orders');
