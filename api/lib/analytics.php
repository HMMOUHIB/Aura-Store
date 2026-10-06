<?php
/* =====================================================================
   Store analytics, computed from the orders, order_items, users and
   traffic_daily tables — so every chart agrees with every table.
   Cancelled orders never count towards revenue or orders.
   ===================================================================== */

/** [start, end, prevStart, prevEnd, granularity] for a range key. Dates are 'Y-m-d H:i:s'. */
function range_bounds(string $range, ?string $gran = null): array
{
    $end = new DateTimeImmutable('tomorrow'); // exclusive: includes all of today
    $days = ['7d' => 7, '30d' => 30, '90d' => 90, '12m' => 365][$range] ?? null;
    if ($range === 'all' || !$days) {
        $first = q('SELECT MIN(order_date) FROM orders')->fetchColumn();
        $start = $first ? (new DateTimeImmutable($first))->setTime(0, 0) : $end->modify('-30 days');
        $days = max(1, (int)$start->diff($end)->days);
    } else {
        $start = $end->modify("-$days days");
    }
    $prevStart = $start->modify("-$days days");
    $gran = in_array($gran, ['day', 'week', 'month'], true) ? $gran : ($days <= 31 ? 'day' : ($days <= 120 ? 'week' : 'month'));
    $f = 'Y-m-d H:i:s';
    return [$start->format($f), $end->format($f), $prevStart->format($f), $start->format($f), $gran, $days];
}

function bucket_sql(string $gran, string $col): string
{
    return match ($gran) {
        'week' => "DATE_SUB(DATE($col), INTERVAL WEEKDAY($col) DAY)",
        'month' => "DATE_FORMAT($col, '%Y-%m-01')",
        default => "DATE($col)",
    };
}

/** Every bucket between start and end, so charts have no gaps on quiet days. */
function bucket_keys(string $start, string $end, string $gran): array
{
    $d = new DateTimeImmutable($start);
    if ($gran === 'week') $d = $d->modify('-' . ((int)$d->format('N') - 1) . ' days');
    if ($gran === 'month') $d = $d->modify('first day of this month');
    $stop = new DateTimeImmutable($end);
    $keys = [];
    while ($d < $stop) {
        $keys[] = $d->format('Y-m-d');
        $d = $d->modify($gran === 'month' ? '+1 month' : ($gran === 'week' ? '+7 days' : '+1 day'));
    }
    return $keys;
}

function kpis(string $start, string $end): array
{
    $o = q("SELECT COUNT(*) orders, COALESCE(SUM(total_price), 0) revenue, COALESCE(SUM(discount), 0) discounts, COUNT(DISTINCT user_id) buyers
        FROM orders WHERE status <> 'Cancelled' AND order_date >= ? AND order_date < ?", [$start, $end])->fetch();
    $cancelled = (int)q("SELECT COUNT(*) FROM orders WHERE status = 'Cancelled' AND order_date >= ? AND order_date < ?", [$start, $end])->fetchColumn();
    $units = (int)q("SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE o.status <> 'Cancelled' AND o.order_date >= ? AND o.order_date < ?", [$start, $end])->fetchColumn();
    // a "new customer" placed their first ever order inside the range
    $new = (int)q("SELECT COUNT(*) FROM (SELECT user_id, MIN(order_date) first FROM orders WHERE status <> 'Cancelled' AND user_id IS NOT NULL GROUP BY user_id) f
        WHERE f.first >= ? AND f.first < ?", [$start, $end])->fetchColumn();
    $signups = (int)q("SELECT COUNT(*) FROM users WHERE role = 'user' AND created_at >= ? AND created_at < ?", [$start, $end])->fetchColumn();
    $visitors = (int)q('SELECT COALESCE(SUM(visitors), 0) FROM traffic_daily WHERE day >= DATE(?) AND day < DATE(?)', [$start, $end])->fetchColumn();
    $orders = (int)$o['orders'];
    $revenue = (float)$o['revenue'];
    return [
        'revenue' => round($revenue, 2),
        'orders' => $orders,
        'aov' => $orders ? round($revenue / $orders, 2) : 0,
        'units' => $units,
        'buyers' => (int)$o['buyers'],
        'newCustomers' => $new,
        'returningCustomers' => max(0, (int)$o['buyers'] - $new),
        'signups' => $signups,
        'visitors' => $visitors,
        'conversion' => $visitors ? round($orders / $visitors * 100, 2) : null,
        'cancelled' => $cancelled,
        'discounts' => round((float)$o['discounts'], 2),
    ];
}

function delta(float|int|null $now, float|int|null $before): ?float
{
    if ($now === null || $before === null || (float)$before == 0.0) return null;
    return round(($now - $before) / $before * 100, 1);
}

function series(string $start, string $end, string $gran): array
{
    $b = bucket_sql($gran, 'o.order_date');
    $rows = q("SELECT $b k, COUNT(*) orders, SUM(o.total_price) revenue FROM orders o
        WHERE o.status <> 'Cancelled' AND o.order_date >= ? AND o.order_date < ? GROUP BY k", [$start, $end])->fetchAll();
    $by = [];
    foreach ($rows as $r) $by[$r['k']] = $r;

    // new vs returning: a customer is "new" in the bucket that holds their first order
    $fb = bucket_sql($gran, 'f.first');
    $cust = q("SELECT $b k,
            COUNT(DISTINCT CASE WHEN $fb = $b THEN o.user_id END) new_c,
            COUNT(DISTINCT CASE WHEN $fb < $b THEN o.user_id END) ret_c
        FROM orders o JOIN (SELECT user_id, MIN(order_date) first FROM orders WHERE status <> 'Cancelled' AND user_id IS NOT NULL GROUP BY user_id) f ON f.user_id = o.user_id
        WHERE o.status <> 'Cancelled' AND o.order_date >= ? AND o.order_date < ? GROUP BY k", [$start, $end])->fetchAll();
    $cb = [];
    foreach ($cust as $r) $cb[$r['k']] = $r;

    $t = bucket_sql($gran, 'day');
    $traffic = q("SELECT $t k, SUM(visitors) v FROM traffic_daily WHERE day >= DATE(?) AND day < DATE(?) GROUP BY k", [$start, $end])->fetchAll(PDO::FETCH_KEY_PAIR);

    $out = [];
    foreach (bucket_keys($start, $end, $gran) as $k) {
        $orders = (int)($by[$k]['orders'] ?? 0);
        $revenue = round((float)($by[$k]['revenue'] ?? 0), 2);
        $v = (int)($traffic[$k] ?? 0);
        $out[] = [
            'date' => $k,
            'revenue' => $revenue,
            'orders' => $orders,
            'aov' => $orders ? round($revenue / $orders, 2) : 0,
            'newCustomers' => (int)($cb[$k]['new_c'] ?? 0),
            'returningCustomers' => (int)($cb[$k]['ret_c'] ?? 0),
            'visitors' => $v,
            'conversion' => $v ? round($orders / $v * 100, 2) : null,
        ];
    }
    return $out;
}

function top_products(string $start, string $end, int $limit = 8): array
{
    $rows = q("SELECT p.id, p.slug, p.name, p.category, p.collection, p.stock, p.meta, p.image, SUM(oi.quantity) units, SUM(oi.quantity * oi.price) revenue
        FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id
        WHERE o.status <> 'Cancelled' AND o.order_date >= ? AND o.order_date < ?
        GROUP BY p.id ORDER BY revenue DESC LIMIT $limit", [$start, $end])->fetchAll();
    return array_map(function ($r) {
        $img = meta_of($r)['images'][0] ?? null;
        return ['id' => (int)$r['id'], 'slug' => $r['slug'], 'name' => $r['name'], 'category' => $r['category'], 'collection' => $r['collection'],
            'stock' => (int)$r['stock'], 'units' => (int)$r['units'], 'revenue' => round((float)$r['revenue'], 2),
            'image' => $img ? image_entry($img, $r['name']) : null];
    }, $rows);
}

function revenue_by(string $col, string $start, string $end): array
{
    $rows = q("SELECT COALESCE(p.$col, 'other') k, SUM(oi.quantity * oi.price) revenue, SUM(oi.quantity) units
        FROM order_items oi JOIN orders o ON o.id = oi.order_id LEFT JOIN products p ON p.id = oi.product_id
        WHERE o.status <> 'Cancelled' AND o.order_date >= ? AND o.order_date < ?
        GROUP BY k ORDER BY revenue DESC", [$start, $end])->fetchAll();
    $total = array_sum(array_column($rows, 'revenue')) ?: 1;
    return array_map(fn($r) => ['key' => $r['k'], 'revenue' => round((float)$r['revenue'], 2), 'units' => (int)$r['units'],
        'share' => round((float)$r['revenue'] / $total * 100, 1)], $rows);
}

function funnel(string $start, string $end): array
{
    $t = q('SELECT COALESCE(SUM(visitors),0) visitors, COALESCE(SUM(product_views),0) views, COALESCE(SUM(add_to_cart),0) atc, COALESCE(SUM(checkouts),0) checkouts
        FROM traffic_daily WHERE day >= DATE(?) AND day < DATE(?)', [$start, $end])->fetch();
    $purchases = (int)q("SELECT COUNT(*) FROM orders WHERE status <> 'Cancelled' AND order_date >= ? AND order_date < ?", [$start, $end])->fetchColumn();
    return [
        ['stage' => 'Visitors', 'value' => (int)$t['visitors']],
        ['stage' => 'Viewed a product', 'value' => (int)$t['views']],
        ['stage' => 'Added to bag', 'value' => (int)$t['atc']],
        ['stage' => 'Started checkout', 'value' => (int)$t['checkouts']],
        ['stage' => 'Purchased', 'value' => $purchases],
    ];
}

function geography(string $start, string $end): array
{
    $rows = q("SELECT COALESCE(NULLIF(o.ship_country, ''), 'Unknown') country, COUNT(*) orders, SUM(o.total_price) revenue
        FROM orders o WHERE o.status <> 'Cancelled' AND o.order_date >= ? AND o.order_date < ?
        GROUP BY country ORDER BY revenue DESC LIMIT 10", [$start, $end])->fetchAll();
    return array_map(fn($r) => ['country' => $r['country'], 'orders' => (int)$r['orders'], 'revenue' => round((float)$r['revenue'], 2)], $rows);
}

function sizes_sold(string $start, string $end): array
{
    $rows = q("SELECT oi.size, SUM(oi.quantity) units FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE o.status <> 'Cancelled' AND o.order_date >= ? AND o.order_date < ? AND oi.size IN ('XS','S','M','L','XL')
        GROUP BY oi.size", [$start, $end])->fetchAll(PDO::FETCH_KEY_PAIR);
    return array_map(fn($s) => ['size' => $s, 'units' => (int)($rows[$s] ?? 0)], ['XS', 'S', 'M', 'L', 'XL']);
}

function status_counts(): array
{
    $rows = q('SELECT status, COUNT(*) n FROM orders GROUP BY status')->fetchAll(PDO::FETCH_KEY_PAIR);
    $out = [];
    foreach (ORDER_STATUSES as $s) $out[$s] = (int)($rows[$s] ?? 0);
    return $out;
}
