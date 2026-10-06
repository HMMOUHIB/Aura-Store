<?php
// Admin products moved into the store app (/admin/products); this old address forwards there.
require __DIR__ . '/../api/lib/legacy.php';
legacy_redirect('admin/products');
