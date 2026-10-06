<?php
/* =====================================================================
   Demo store data — clearly isolated: every row it writes carries
   is_demo = 1 (traffic uses source = 'demo'), and demo_remove() deletes
   exactly those rows. Real accounts, products and orders are never
   touched.

   demo_load() replays the store day by day from launch (catalog.json →
   brand.founded) to now: demand grows over the year, follows the week
   and the seasons, spikes on each collection drop; customers come back;
   order timelines are cut at the current moment, so recent orders are
   still pending or on their way. Analytics are then computed from these
   rows like from any real order, which keeps every number consistent.
   ===================================================================== */

require_once __DIR__ . '/catalog.php';

const DEMO_SEED = 20251114;

function demo_remove(): array
{
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $out = [];
        $out['reviews'] = $pdo->exec('DELETE FROM reviews WHERE is_demo = 1');
        $out['orders'] = $pdo->exec('DELETE FROM orders WHERE is_demo = 1'); // items + events cascade
        $out['customers'] = $pdo->exec('DELETE FROM users WHERE is_demo = 1');
        $pdo->exec('DELETE FROM inventory_log WHERE is_demo = 1');
        $pdo->exec('DELETE FROM notifications WHERE is_demo = 1');
        $pdo->exec("DELETE FROM traffic_daily WHERE source = 'demo'");
        $pdo->exec("DELETE FROM promotions WHERE is_demo = 1 AND code NOT IN (SELECT promo_code FROM orders WHERE promo_code IS NOT NULL)");
        // a demo product that a real customer has ordered stays (archived) so their order keeps its lines
        $kept = $pdo->exec("UPDATE products p SET status = 'archived' WHERE p.is_demo = 1 AND EXISTS (SELECT 1 FROM order_items oi WHERE oi.product_id = p.id)");
        $out['products'] = $pdo->exec('DELETE FROM products WHERE is_demo = 1 AND NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.product_id = products.id)');
        $out['productsArchived'] = $kept;
        $pdo->exec("DELETE FROM collections WHERE is_demo = 1 AND slug NOT IN (SELECT DISTINCT collection FROM products WHERE collection IS NOT NULL)");
        $pdo->exec("DELETE FROM settings WHERE `key` = 'demo_loaded_at'");
        $pdo->commit();
        return $out;
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function demo_load(): array
{
    demo_remove();
    $pdo = db();
    mt_srand(DEMO_SEED);
    $cat = catalog_file();
    $people = json_decode((string)file_get_contents(AURA_ROOT . '/data/people.json'), true);
    $pool = json_decode((string)file_get_contents(AURA_ROOT . '/data/review-pool.json'), true);

    $now = new DateTimeImmutable();
    $today = $now->setTime(0, 0);
    $founded = new DateTimeImmutable($cat['brand']['founded']);

    $pdo->beginTransaction();
    try {
        /* ── collections ── */
        $st = $pdo->prepare('INSERT INTO collections (slug, name, number, tagline, description, accent, cover, video, released_at, status, sort, is_demo)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, \'active\', ?, 1)
            ON DUPLICATE KEY UPDATE name = VALUES(name), number = VALUES(number), tagline = VALUES(tagline), description = VALUES(description),
              accent = VALUES(accent), cover = VALUES(cover), video = VALUES(video), released_at = VALUES(released_at), status = \'active\', sort = VALUES(sort)');
        foreach ($cat['collections'] as $i => $c) {
            $st->execute([$c['slug'], $c['name'], $c['number'], $c['tagline'], $c['description'], $c['accent'], $c['cover'], $c['video'], $c['releasedAt'], $i]);
        }

        /* ── products (stock set at the end, from the replayed sales) ── */
        $st = $pdo->prepare('INSERT INTO products (slug, sku, name, category, collection, price, compare_at_price, status, featured, description, image, meta, released_at, stock, created_at, is_demo)
            VALUES (?, ?, ?, ?, ?, ?, ?, \'active\', ?, ?, ?, ?, ?, ?, ?, 1)
            ON DUPLICATE KEY UPDATE sku = VALUES(sku), name = VALUES(name), category = VALUES(category), collection = VALUES(collection), price = VALUES(price),
              compare_at_price = VALUES(compare_at_price), status = \'active\', featured = VALUES(featured), description = VALUES(description), image = VALUES(image),
              meta = VALUES(meta), released_at = VALUES(released_at), stock = VALUES(stock), created_at = VALUES(created_at), is_demo = 1');
        $products = [];
        foreach ($cat['products'] as $p) {
            $meta = array_intersect_key($p, array_flip(['shortDescription', 'colors', 'sizes', 'fit', 'material', 'details', 'care', 'tags', 'badge', 'images', 'cutout', 'cutoutFit', 'garment', 'video']));
            $st->execute([$p['slug'], $p['sku'], $p['name'], $p['category'], $p['collection'], $p['price'], $p['compareAtPrice'], $p['featured'] ? 1 : 0,
                $p['description'], $p['images'][0] ?? null, json_encode($meta, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                $p['releasedAt'], $p['stock'], $p['releasedAt'] . ' 09:00:00']);
            $id = (int)$pdo->query('SELECT id FROM products WHERE slug = ' . $pdo->quote($p['slug']))->fetchColumn();
            $products[] = ['id' => $id, 'sold' => 0, 'sales' => []] + $p; // the database id, not the data file's
        }

        /* ── promotions ── */
        $promos = [
            ['WELCOME10', '10% off a first order', 'percent', 10, 0, $cat['brand']['founded'] . ' 00:00:00', null, null, 1, 1],
            ['CORE20', '€20 off orders over €150', 'fixed', 20, 150, '2026-06-01 00:00:00', null, null, 0, 1],
            ['NIGHTSHIFT15', 'Afterdark launch week, 15% off', 'percent', 15, 0, '2026-09-12 00:00:00', '2026-09-19 23:59:59', null, 0, 1],
            ['ECLIPSE-PRIVATE', 'Eclipse early access for members', 'percent', 20, 0, '2026-02-18 00:00:00', '2026-02-21 23:59:59', 150, 0, 0],
            ['COLDSNAP', 'Winter weekend, 15% off jackets', 'percent', 15, 0, '2026-11-20 00:00:00', '2026-11-23 23:59:59', null, 0, 1],
        ];
        $st = $pdo->prepare('INSERT INTO promotions (code, description, type, value, min_subtotal, starts_at, ends_at, usage_limit, new_customers_only, active, created_at, is_demo)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1) ON DUPLICATE KEY UPDATE description = VALUES(description)');
        foreach ($promos as $p) $st->execute([...$p, min($p[5], $now->format('Y-m-d H:i:s'))]);

        /* ── replay the year ── */
        $drops = [];
        foreach ($cat['collections'] as $c) if ($c['releasedAt'] > $cat['brand']['founded']) $drops[$c['slug']] = new DateTimeImmutable($c['releasedAt']);
        $soldOutAt = ['afterdark-smoke-tee' => (new DateTimeImmutable('2026-09-12'))->modify('+16 days')]; // the hand-dyed batch ran out
        $saleStart = new DateTimeImmutable('2026-09-01'); // end-of-summer markdowns on two Eclipse pieces

        $customers = [];   // id => profile
        $emails = [];
        $span = max(1, $founded->diff($today)->days);
        $insUser = $pdo->prepare("INSERT INTO users (name, email, password, role, status, city, country, created_at, last_login_at, is_demo) VALUES (?, ?, '!demo-account', 'user', 'active', ?, ?, ?, ?, 1)");
        $insOrder = $pdo->prepare('INSERT INTO orders (user_id, total_price, subtotal, discount, shipping_fee, promo_code, status, payment_method, payment_status,
            ship_name, ship_line1, ship_city, ship_postal, ship_country, order_date, updated_at, is_demo) VALUES (?, ?, ?, ?, ?, ?, ?, \'Pay on delivery\', ?, ?, ?, ?, ?, ?, ?, ?, 1)');
        $traffic = [];
        $reviewQueue = [];
        $stats = ['orders' => 0, 'customers' => 0, 'signups' => 0, 'reviews' => 0];

        for ($d = $founded; $d <= $today; $d = $d->modify('+1 day')) {
            $t = $founded->diff($d)->days / $span;
            $lambda = demo_demand($d, $t, $founded, $drops);
            $isToday = $d == $today;
            $dayFraction = $isToday ? (($now->getTimestamp() - $today->getTimestamp()) / 86400) : 1.0;
            $n = demo_poisson($lambda * $dayFraction);

            // people who sign up without buying (yet)
            $signups = demo_poisson($lambda * 0.28 * $dayFraction);
            for ($i = 0; $i < $signups; $i++) {
                $prof = demo_person($people, $emails);
                $at = demo_time($d, $now);
                $insUser->execute([$prof['name'], $prof['email'], $prof['city'], $prof['country'], $at->format('Y-m-d H:i:s'), null]);
                $stats['signups']++;
            }

            $dayOrders = 0;
            for ($k = 0; $k < $n; $k++) {
                $at = demo_time($d, $now);
                // returning or new customer
                $pReturn = 0.10 + 0.24 * $t + (demo_drop_boost($d, $drops) > 1.2 ? 0.08 : 0);
                $cust = null;
                if ($customers && demo_rand() < $pReturn) $cust = demo_pick_returning($customers, $d);
                if (!$cust) {
                    $prof = demo_person($people, $emails);
                    $joined = demo_rand() < 0.3 ? max($founded->getTimestamp(), $at->getTimestamp() - (int)(demo_rand() * 45 * 86400)) : $at->getTimestamp() - (int)(120 + demo_rand() * 2400);
                    $insUser->execute([$prof['name'], $prof['email'], $prof['city'], $prof['country'], date('Y-m-d H:i:s', max($founded->getTimestamp(), $joined)), $at->format('Y-m-d H:i:s')]);
                    $cust = $prof + ['id' => (int)$pdo->lastInsertId(), 'orders' => 0, 'last' => null];
                    $customers[$cust['id']] = $cust;
                    $stats['customers']++;
                }

                // basket
                $lines = demo_basket($products, $d, $drops, $soldOutAt, $saleStart);
                if (!$lines) continue;
                $subtotal = array_sum(array_map(fn($l) => $l['price'] * $l['qty'], $lines));

                // promotion
                $promo = null;
                $discount = 0.0;
                $ds = $d->format('Y-m-d');
                if ($cust['orders'] === 0 && demo_rand() < 0.11) { $promo = 'WELCOME10'; $discount = round($subtotal * 0.10, 2); }
                elseif ($ds >= '2026-09-12' && $ds <= '2026-09-19' && demo_rand() < 0.22) { $promo = 'NIGHTSHIFT15'; $discount = round($subtotal * 0.15, 2); }
                elseif ($ds >= '2026-02-18' && $ds <= '2026-02-21' && demo_rand() < 0.3) { $promo = 'ECLIPSE-PRIVATE'; $discount = round($subtotal * 0.20, 2); }
                elseif ($ds >= '2026-06-01' && $subtotal >= 150 && demo_rand() < 0.07) { $promo = 'CORE20'; $discount = 20.0; }
                $after = $subtotal - $discount;
                $shipping = $after >= 150 ? 0.0 : 8.0;
                $total = round($after + $shipping, 2);

                // the order's whole life, then cut at "now"
                $timeline = demo_timeline($at, $cust['country'], demo_rand() < 0.03);
                $status = 'Pending';
                $updated = $at;
                foreach ($timeline as [$s, $when]) if ($when <= $now) { $status = $s; $updated = $when; }
                $payment = $status === 'Delivered' ? 'Paid' : ($status === 'Cancelled' ? 'Void' : 'Due');

                $insOrder->execute([$cust['id'], $total, round($subtotal, 2), $discount, $shipping, $promo, $status, $payment,
                    $cust['name'], $cust['street'], $cust['city'], $cust['postal'], $cust['country'], $at->format('Y-m-d H:i:s'), $updated->format('Y-m-d H:i:s')]);
                $oid = (int)$pdo->lastInsertId();

                $vals = [];
                $args = [];
                foreach ($lines as $l) {
                    $vals[] = '(?, ?, ?, ?, ?, ?, ?, ?)';
                    array_push($args, $oid, $l['id'], $l['name'], $l['sku'], $l['size'], $l['color'], $l['price'], $l['qty']);
                    if ($status !== 'Cancelled') {
                        $products[$l['idx']]['sold'] += $l['qty'];
                        $products[$l['idx']]['sales'][] = [$at->getTimestamp(), $l['qty']];
                    }
                }
                $pdo->prepare('INSERT INTO order_items (order_id, product_id, product_name, sku, size, color, price, quantity) VALUES ' . implode(',', $vals))->execute($args);

                $ev = [];
                $evArgs = [];
                foreach ($timeline as [$s, $when]) {
                    if ($when > $now) break;
                    $ev[] = '(?, ?, ?, ?)';
                    array_push($evArgs, $oid, $s, $s === 'Pending' ? 'Order placed' : null, $when->format('Y-m-d H:i:s'));
                }
                $pdo->prepare('INSERT INTO order_events (order_id, status, note, created_at) VALUES ' . implode(',', $ev))->execute($evArgs);

                if ($status === 'Delivered') {
                    $deliveredAt = end($timeline)[1];
                    foreach ($lines as $l) if (demo_rand() < 0.14) $reviewQueue[] = [$products[$l['idx']], $cust['id'], $oid, $deliveredAt];
                }

                $cust['orders']++;
                $cust['last'] = $at;
                $customers[$cust['id']] = $cust;
                $dayOrders++;
                $stats['orders']++;
            }

            // traffic: what this day's demand implies, at a realistic conversion rate
            $cr = 0.0185 + 0.004 * sin($t * 9.1) + (demo_drop_boost($d, $drops) > 1.4 ? 0.007 : 0);
            $visitors = (int)round($lambda * $dayFraction / $cr * (0.92 + demo_rand() * 0.16));
            $atc = (int)round($visitors * (0.068 + demo_rand() * 0.02));
            $traffic[] = [$d->format('Y-m-d'), $visitors, (int)round($visitors * (0.56 + demo_rand() * 0.1)), $atc, max($dayOrders, (int)round($atc * (0.42 + demo_rand() * 0.1)))];
        }

        // most recent order per customer drives "last seen"
        $st = $pdo->prepare('UPDATE users SET last_login_at = ? WHERE id = ?');
        foreach ($customers as $c) {
            if (!$c['last']) continue;
            $seen = min($c['last']->modify('+' . (int)(demo_rand() * 20) . ' days'), $now);
            $st->execute([$seen->format('Y-m-d H:i:s'), $c['id']]);
        }

        foreach (array_chunk($traffic, 200) as $chunk) {
            $pdo->prepare("INSERT INTO traffic_daily (day, source, visitors, product_views, add_to_cart, checkouts) VALUES "
                . implode(',', array_fill(0, count($chunk), "(?, 'demo', ?, ?, ?, ?)")))->execute(array_merge(...$chunk));
        }

        /* ── reviews ── */
        $used = [];
        $st = $pdo->prepare('INSERT IGNORE INTO reviews (product_id, user_id, order_id, rating, title, body, fit, created_at, is_demo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)');
        foreach ($reviewQueue as [$p, $uid, $oid, $delivered]) {
            $when = $delivered->modify('+' . (2 + (int)(demo_rand() * 19)) . ' days')->setTime(8 + (int)(demo_rand() * 14), (int)(demo_rand() * 60));
            if ($when > $now) continue;
            $quality = 4.35 + min(0.5, $p['popularity'] * 0.045);
            $rating = (int)max(1, min(5, round($quality + demo_normal() * 0.75)));
            $r = demo_pick_review($pool[$p['category']] ?? $pool['accessories'], $rating, $p['tags'] ?? [], $used[$p['slug']] ?? []);
            if (!$r) continue;
            $used[$p['slug']][] = $r['title'];
            $st->execute([$p['id'], $uid, $oid, $r['rating'], $r['title'], $r['body'], $p['category'] === 'accessories' ? null : demo_fit($p['fit']), $when->format('Y-m-d H:i:s')]);
            $stats['reviews'] += $st->rowCount();
        }

        /* ── inventory: opening stock and restocks that end exactly at today's stock ── */
        $st = $pdo->prepare('INSERT INTO inventory_log (product_id, delta, stock_after, reason, note, created_at, is_demo) VALUES (?, ?, ?, ?, ?, ?, 1)');
        foreach ($products as $p) {
            $sold = $p['sold'];
            $final = $p['stock'];
            $restocks = intdiv($sold, 140);
            $each = $restocks ? (int)round($sold / ($restocks + 1)) : 0;
            $opening = max(1, $final + $sold - $restocks * $each);
            $release = new DateTimeImmutable($p['releasedAt'] . ' 08:30:00');
            $span2 = max(1, $release->diff($now)->days);
            $events = [[$release->getTimestamp(), $opening, 'restock', 'Opening stock']];
            for ($i = 1; $i <= $restocks; $i++) {
                $events[] = [$release->modify('+' . (int)($span2 * $i / ($restocks + 1)) . ' days')->getTimestamp(), $each, 'restock', 'Production run ' . ($i + 1)];
            }
            usort($p['sales'], fn($a, $b) => $a[0] <=> $b[0]);
            $level = 0;
            $si = 0;
            foreach ($events as [$ts, $qty, $reason, $note]) {
                while ($si < count($p['sales']) && $p['sales'][$si][0] < $ts) { $level -= $p['sales'][$si][1]; $si++; }
                $level += $qty;
                $st->execute([$p['id'], $qty, max(0, $level), $reason, $note, date('Y-m-d H:i:s', $ts)]);
            }
            $pdo->prepare('UPDATE products SET stock = ? WHERE id = ?')->execute([$final, $p['id']]);
        }

        $pdo->prepare("REPLACE INTO settings (`key`, `value`) VALUES ('demo_loaded_at', ?)")->execute([$now->format('Y-m-d H:i:s')]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    return $stats + ['products' => count($products)];
}

/* ── demand model ─────────────────────────────────────────────────── */

function demo_demand(DateTimeImmutable $d, float $t, DateTimeImmutable $founded, array $drops): float
{
    $smooth = $t * $t * (3 - 2 * $t);
    $base = 1.7 + 4.4 * $smooth;
    $week = [1 => 0.86, 0.9, 0.95, 1.0, 1.1, 1.2, 1.14][(int)$d->format('N')];
    $m = (int)$d->format('n');
    $day = (int)$d->format('j');
    $season = [1 => 0.82, 0.9, 0.95, 1.0, 1.0, 0.94, 0.8, 0.78, 1.04, 1.0, 1.08, 1.22][$m];
    if ($m === 12 && $day >= 23) $season = 0.62;
    $events = 1.0;
    $sinceLaunch = $founded->diff($d)->days;
    if ($sinceLaunch < 7) $events *= 1 + 1.6 * exp(-$sinceLaunch / 2.2);
    $ds = $d->format('Y-m-d');
    if ($ds >= '2025-11-27' && $ds <= '2025-12-01') $events *= 2.3;
    return $base * $week * $season * $events * demo_drop_boost($d, $drops);
}

function demo_drop_boost(DateTimeImmutable $d, array $drops): float
{
    $b = 1.0;
    foreach ($drops as $when) {
        $diff = (int)$when->diff($d)->format('%r%a');
        if ($diff >= 0 && $diff < 12) $b *= 1 + 2.3 * exp(-$diff / 2.6);
    }
    return $b;
}

function demo_basket(array $products, DateTimeImmutable $d, array $drops, array $soldOutAt, DateTimeImmutable $saleStart): array
{
    $m = (int)$d->format('n');
    $seasonCat = [
        'jackets' => in_array($m, [11, 12, 1, 2], true) ? 1.35 : (in_array($m, [5, 6, 7, 8], true) ? 0.35 : 1.0),
        't-shirts' => in_array($m, [5, 6, 7, 8], true) ? 1.5 : (in_array($m, [11, 12, 1, 2], true) ? 0.7 : 1.0),
        'hoodies' => in_array($m, [6, 7, 8], true) ? 0.6 : (in_array($m, [11, 12, 1, 2, 3], true) ? 1.2 : 1.0),
        'pants' => 1.0,
        'accessories' => $m === 12 ? 1.5 : 1.0,
    ];
    $weights = [];
    foreach ($products as $i => $p) {
        $rel = new DateTimeImmutable($p['releasedAt']);
        if ($rel > $d) continue;
        if (isset($soldOutAt[$p['slug']]) && $d >= $soldOutAt[$p['slug']]) continue;
        $w = $p['popularity'] ** 1.9 * $seasonCat[$p['category']];
        $age = (int)$rel->diff($d)->days;
        if ($age < 21) $w *= 1 + 2.2 * exp(-$age / 6);
        $weights[$i] = $w;
    }
    if (!$weights) return [];
    $r = demo_rand();
    $count = $r < 0.64 ? 1 : ($r < 0.91 ? 2 : ($r < 0.98 ? 3 : 4));
    $lines = [];
    for ($k = 0; $k < $count && $weights; $k++) {
        $i = demo_weighted($weights);
        unset($weights[$i]);
        $p = $products[$i];
        $qty = $p['category'] === 't-shirts' && demo_rand() < 0.08 ? 2 : 1;
        $price = ($p['compareAtPrice'] && $d < $saleStart) ? (float)$p['compareAtPrice'] : (float)$p['price'];
        $sizes = $p['sizes'];
        $size = count($sizes) === 5 ? $sizes[demo_weighted([0.06, 0.21, 0.34, 0.27, 0.12])] : $sizes[(int)(demo_rand() * count($sizes))];
        $colors = $p['colors'];
        $color = count($colors) === 1 || demo_rand() < 0.55 ? $colors[0]['name'] : $colors[1 + (int)(demo_rand() * (count($colors) - 1))]['name'];
        $lines[] = ['idx' => $i, 'id' => $p['id'], 'name' => $p['name'], 'sku' => $p['sku'], 'size' => $size, 'color' => $color, 'qty' => $qty, 'price' => $price];
    }
    return $lines;
}

/** Pending → Processing → Shipped → Delivered (or Cancelled), as timestamps. */
function demo_timeline(DateTimeImmutable $at, string $country, bool $cancel): array
{
    $t = [['Pending', $at]];
    $processing = $at->modify('+' . (int)(3 * 3600 + demo_rand() * 17 * 3600) . ' seconds');
    if ($cancel) {
        if (demo_rand() < 0.5) $t[] = ['Processing', $processing];
        $t[] = ['Cancelled', $processing->modify('+' . (int)(1800 + demo_rand() * 20 * 3600) . ' seconds')];
        return $t;
    }
    $t[] = ['Processing', $processing];
    $shipped = $processing->modify('+' . (int)(10 * 3600 + demo_rand() * 26 * 3600) . ' seconds');
    $t[] = ['Shipped', $shipped];
    $far = in_array($country, ['Tunisia', 'Morocco', 'Sweden', 'Ireland', 'Denmark'], true) ? 2 : 0;
    $t[] = ['Delivered', $shipped->modify('+' . (int)((2 + $far) * 86400 + demo_rand() * 3 * 86400) . ' seconds')];
    return $t;
}

/* ── people ───────────────────────────────────────────────────────── */

function demo_person(array $people, array &$emails): array
{
    $countries = $people['countries'];
    $c = $countries[demo_weighted(array_column($countries, 'weight'))];
    $city = $c['cities'][demo_weighted(array_column($c['cities'], 1))][0];
    $first = $c['first'][(int)(demo_rand() * count($c['first']))];
    $last = $c['last'][(int)(demo_rand() * count($c['last']))];
    $plain = fn($s) => strtolower(preg_replace('/[^a-z]/i', '', strtr($s, [
        'á' => 'a', 'à' => 'a', 'â' => 'a', 'ä' => 'a', 'ã' => 'a', 'å' => 'a', 'Á' => 'A', 'Å' => 'A', 'ç' => 'c', 'é' => 'e', 'è' => 'e', 'ê' => 'e',
        'ë' => 'e', 'É' => 'E', 'í' => 'i', 'ï' => 'i', 'î' => 'i', 'ñ' => 'n', 'ó' => 'o', 'ò' => 'o', 'ô' => 'o', 'ö' => 'o', 'ø' => 'o', 'Ö' => 'O',
        'ú' => 'u', 'ü' => 'u', 'û' => 'u', 'Ü' => 'U', 'ß' => 'ss', 'æ' => 'ae', 'Ø' => 'O', 'ő' => 'o', 'Ő' => 'O',
    ])));
    $f = $plain($first);
    $l = $plain($last);
    $styles = ["$f.$l", "$f$l", "{$f}_{$l}", substr($f, 0, 1) . $l, "$f." . substr($l, 0, 1), "$l.$f"];
    $domain = $people['emailDomains'][(int)(demo_rand() * count($people['emailDomains']))];
    $local = $styles[(int)(demo_rand() * count($styles))];
    $email = "$local@$domain";
    while (isset($emails[$email])) $email = $local . (int)(10 + demo_rand() * 89) . "@$domain";
    $emails[$email] = true;
    $postal = preg_replace_callback('/[#@]/', fn($m) => $m[0] === '#' ? (string)(int)(demo_rand() * 10) : chr(65 + (int)(demo_rand() * 26)), $c['postal']);
    $street = (1 + (int)(demo_rand() * 140)) . ' ' . $c['streets'][(int)(demo_rand() * count($c['streets']))];
    return ['name' => "$first $last", 'email' => $email, 'city' => $city, 'country' => $c['name'], 'postal' => $postal, 'street' => $street];
}

function demo_pick_returning(array $customers, DateTimeImmutable $d): ?array
{
    // recent and loyal customers are likelier to come back; sample a few candidates and keep the best
    $keys = array_keys($customers);
    $best = null;
    $bestScore = -1;
    for ($i = 0; $i < 6; $i++) {
        $c = $customers[$keys[(int)(demo_rand() * count($keys))]];
        if (!$c['last'] || $c['last']->format('Y-m-d') === $d->format('Y-m-d')) continue;
        $days = max(1, $c['last']->diff($d)->days);
        $score = (1 + $c['orders']) * exp(-$days / 140) * (0.5 + demo_rand());
        if ($days < 7) $score *= 0.2;
        if ($score > $bestScore) { $best = $c; $bestScore = $score; }
    }
    return $best;
}

function demo_pick_review(array $pool, int $rating, array $tags, array $used): ?array
{
    $fits = array_values(array_filter($pool, fn($r) => empty($r['needs']) || array_intersect($r['needs'], $tags)));
    $fresh = array_values(array_filter($fits, fn($r) => !in_array($r['title'], $used, true)));
    $cands = $fresh ?: $fits;
    if (!$cands) return null;
    usort($cands, fn($a, $b) => abs($a['rating'] - $rating) <=> abs($b['rating'] - $rating) ?: (demo_rand() <=> 0.5));
    $closest = abs($cands[0]['rating'] - $rating);
    $same = array_values(array_filter($cands, fn($r) => abs($r['rating'] - $rating) === $closest));
    // specific reviews (with "needs") are preferred when they fit: they read most like the real piece
    usort($same, fn($a, $b) => (empty($b['needs']) ? 0 : 1) <=> (empty($a['needs']) ? 0 : 1));
    return demo_rand() < 0.6 ? $same[0] : $same[(int)(demo_rand() * count($same))];
}

function demo_fit(?string $fitText): string
{
    $f = strtolower((string)$fitText);
    $large = str_contains($f, 'oversized') || str_contains($f, 'size down') ? 0.42 : (str_contains($f, 'boxy') || str_contains($f, 'wide') ? 0.2 : 0.1);
    $small = str_contains($f, 'close') || str_contains($f, 'tapered') || str_contains($f, 'cropped') ? 0.18 : 0.07;
    $r = demo_rand();
    return $r < $large ? 'large' : ($r < $large + $small ? 'small' : 'true');
}

/* ── random helpers (seeded mt_rand, so a reload replays the same store) ── */

function demo_rand(): float { return mt_rand() / (mt_getrandmax() + 1); }

function demo_normal(): float
{
    $u = max(1e-9, demo_rand());
    return sqrt(-2 * log($u)) * cos(2 * M_PI * demo_rand());
}

function demo_poisson(float $lambda): int
{
    if ($lambda <= 0) return 0;
    $l = exp(-$lambda);
    $k = 0;
    $p = 1.0;
    do { $k++; $p *= demo_rand(); } while ($p > $l);
    return $k - 1;
}

function demo_weighted(array $weights): int|string
{
    $sum = array_sum($weights);
    $r = demo_rand() * $sum;
    foreach ($weights as $k => $w) { $r -= $w; if ($r < 0) return $k; }
    return array_key_last($weights);
}

/** A time on day $d, weighted towards lunch and the evening, never in the future. */
function demo_time(DateTimeImmutable $d, DateTimeImmutable $now): DateTimeImmutable
{
    $hours = [0.4, 0.2, 0.1, 0.05, 0.05, 0.1, 0.3, 0.7, 1.0, 1.2, 1.4, 1.7, 2.1, 2.0, 1.6, 1.5, 1.5, 1.7, 2.0, 2.4, 2.8, 2.9, 2.3, 1.2];
    for ($try = 0; $try < 8; $try++) {
        $h = demo_weighted($hours);
        $t = $d->setTime((int)$h, (int)(demo_rand() * 60), (int)(demo_rand() * 60));
        if ($t <= $now) return $t;
    }
    return $now->modify('-' . (int)(demo_rand() * 1800 + 60) . ' seconds');
}
