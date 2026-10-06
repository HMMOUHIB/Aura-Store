<?php
// Admin customers moved into the store app (/admin/customers); this old address forwards there.
require __DIR__ . '/../api/lib/legacy.php';
legacy_redirect('admin/customers');
