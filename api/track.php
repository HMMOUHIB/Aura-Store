<?php
/* =====================================================================
   POST api/track.php { event: visit | product_view | add_to_cart | checkout }
   Feeds the conversion funnel in the admin. Each stage is counted once
   per browser session per day, so the numbers are sessions, not clicks.
   No personal data is stored: only daily totals.
   ===================================================================== */
require __DIR__ . '/lib/bootstrap.php';

if (method() !== 'POST') fail('Use POST.', 405);
$columns = ['visit' => 'visitors', 'product_view' => 'product_views', 'add_to_cart' => 'add_to_cart', 'checkout' => 'checkouts'];
$event = (string)input('event', '');
if (!isset($columns[$event])) fail('Unknown event.', 422);

// the team browsing their own store doesn't count as traffic
$u = current_user();
if ($u && $u['role'] === 'admin') ok(['counted' => false]);

$today = date('Y-m-d');
$seen = $_SESSION['tracked'][$today] ?? [];
$todo = [];
// any stage implies the visit, so a deep link straight to a product still counts as a visitor
foreach ($event === 'visit' ? ['visit'] : ['visit', $event] as $e) if (empty($seen[$e])) $todo[] = $e;
if (!$todo) ok(['counted' => false]);

$set = implode(', ', array_map(fn($e) => "{$columns[$e]} = {$columns[$e]} + 1", $todo));
$ins = implode(', ', array_map(fn($e) => $columns[$e], $todo));
$ones = implode(', ', array_fill(0, count($todo), '1'));
q("INSERT INTO traffic_daily (day, source, $ins) VALUES (?, 'live', $ones) ON DUPLICATE KEY UPDATE $set", [$today]);
foreach ($todo as $e) $seen[$e] = true;
$_SESSION['tracked'] = [$today => $seen]; // older days are dropped
ok(['counted' => true]);
