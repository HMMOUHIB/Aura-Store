<?php
/* =====================================================================
   Load or remove the demo store data from the command line:
     php tools/demo-data.php load      replay a year of orders, customers, reviews and traffic
     php tools/demo-data.php remove    delete every demo row (real data is untouched)
     php tools/demo-data.php status
   The same actions are in the admin under Settings → Demo data.
   ===================================================================== */
if (PHP_SAPI !== 'cli') exit("Run this from the command line.\n");

require __DIR__ . '/../api/lib/bootstrap.php';
require __DIR__ . '/../api/lib/demo.php';

$cmd = $argv[1] ?? 'status';
$t = microtime(true);
$result = match ($cmd) {
    'load' => demo_load(),
    'remove' => demo_remove(),
    default => q('SELECT (SELECT COUNT(*) FROM users WHERE is_demo = 1) customers, (SELECT COUNT(*) FROM orders WHERE is_demo = 1) orders,
                 (SELECT COUNT(*) FROM products WHERE is_demo = 1) products, (SELECT COUNT(*) FROM reviews WHERE is_demo = 1) reviews')->fetch(),
};
echo json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), "\n";
printf("done in %.1fs\n", microtime(true) - $t);
