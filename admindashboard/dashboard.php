<?php
// Admin overview moved into the store app (/admin); this old address forwards there.
require __DIR__ . '/../api/lib/legacy.php';
legacy_redirect('admin');
