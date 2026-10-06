<?php
/* =====================================================================
   api/assistant.php — the Aura Store assistant (chat).
   The browser sends a question and the last few turns. This endpoint decides
   who is asking (from the session, never from the request), gathers the live
   store facts and asks the assistant service (chatbot/backend/main.py).
   ===================================================================== */

require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/catalog.php';
require __DIR__ . '/lib/analytics.php';

require_post();

// 20 questions per 5 minutes per visitor is plenty for a person and stops a script
$hits = array_values(array_filter($_SESSION['assistant_hits'] ?? [], fn($t) => $t > time() - 300));
if (count($hits) >= 20) fail('Give me a minute to catch up, then ask again.', 429, 'throttled');
$_SESSION['assistant_hits'] = [...$hits, time()];

$message = str_in('message', 1000);
if ($message === '') fail('Type a question first.', 422);
$history = [];
foreach (array_slice((array)input('history', []), -8) as $turn) {
    if (!is_array($turn)) continue;
    $content = mb_substr(trim((string)($turn['content'] ?? '')), 0, 1000);
    if ($content !== '') $history[] = ['role' => ($turn['role'] ?? '') === 'assistant' ? 'assistant' : 'user', 'content' => $content];
}

$user = current_user();
$asAdmin = $user && $user['role'] === 'admin' && input('surface') === 'admin';
$facts = $asAdmin ? admin_facts() : store_facts($user);
$active = q("SELECT slug, name FROM products WHERE status = 'active'")->fetchAll();
// the model call takes a few seconds: don't hold the session lock (other requests would queue behind it)
session_write_close();

$payload = [
    'message' => $message,
    'history' => $history,
    'user_name' => $user['name'] ?? 'there',
    'email' => $user['email'] ?? 'not signed in',
    'user_role' => $asAdmin ? 'admin' : 'user',
    'db_context' => $facts,
];
[$status, $res] = call_assistant($payload);
if ($status !== 200 || !is_array($res) || empty($res['reply'])) {
    // the AI service is down or has no valid key: answer what the store itself knows, and say so
    ok(($asAdmin ? admin_basic_answer($message) : basic_answer($message, $user)) + ['mode' => 'basic']);
}

// pieces the reply names, so the chat can show them as cards
$reply = (string)$res['reply'];
$mentioned = [];
foreach ($active as $p) {
    if (mb_stripos($reply, $p['name']) !== false) $mentioned[] = $p['slug'];
    if (count($mentioned) >= 3) break;
}
ok(['reply' => $reply, 'quickReplies' => array_slice((array)($res['quick_replies'] ?? []), 0, 4), 'products' => $mentioned, 'mode' => 'ai']);

/* ───────────────────────────────────────────────────────────────────── */

function call_assistant(array $payload): array
{
    $url = rtrim(env('CHATBOT_URL', 'http://127.0.0.1:8000'), '/') . '/chat';
    $headers = ['Content-Type: application/json', 'Accept: application/json'];
    if ($secret = env('CHATBOT_SECRET')) $headers[] = 'X-Aura-Key: ' . $secret;
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE),
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_TIMEOUT => 30,
    ]);
    $body = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return [$status, $body === false ? null : json_decode($body, true)];
}

/** What a shopper's assistant may know: the catalog, the policies and this customer's own orders. */
function store_facts(?array $user): string
{
    $s = settings();
    $fee = money((float)$s['shipping_fee']);
    $free = money((float)$s['free_shipping_threshold']);
    $out = [
        "Store: Aura Store, streetwear designed in Tunis. Studio email: {$s['store_email']}.",
        "Shipping: $fee per order, free from $free. Ships to Austria, Belgium, Denmark, Finland, France, Germany, Ireland, Italy, Luxembourg, Morocco, Netherlands, Portugal, Spain, Sweden, Switzerland, Tunisia.",
        'Delivery: France/Belgium/Netherlands/Luxembourg/Germany 2-3 working days; Italy/Spain/Portugal/Austria/Switzerland 3-4; Ireland/Denmark/Sweden/Finland 3-5; Tunisia/Morocco 4-7. Orders are packed within one working day.',
        'Payment: pay on delivery, in cash or by card at the door. Nothing is charged online.',
        'Returns: free within 30 days of delivery, unworn with tags; write to the studio email to start one. Jacket repairs (zips, seams, snaps) are free for two years.',
        'Size guide (body measurements in cm, chest width / length): tops XS 55/68, S 58/70, M 61/72, L 64/74, XL 67/76. Pants waist: XS 72, S 76, M 80, L 84, XL 88.',
    ];

    $ctx = catalog_context();
    $rows = q("SELECT * FROM products WHERE status = 'active' ORDER BY featured DESC, released_at DESC")->fetchAll();
    $cats = array_column(categories(), 'name', 'slug');
    $cols = array_column(q("SELECT slug, name, tagline FROM collections WHERE status = 'active' ORDER BY sort")->fetchAll(), null, 'slug');
    $out[] = 'Collections: ' . implode('; ', array_map(fn($c) => "{$c['name']} ({$c['tagline']})", $cols)) . '.';
    $out[] = 'Catalog (name | category | collection | price | sizes | colours | stock | fit | description):';
    foreach ($rows as $r) {
        $p = shape_product($r, $ctx);
        $stock = match ($p['stockStatus']) { 'out' => 'sold out', 'low' => "only {$p['stock']} left", default => 'in stock' };
        $price = money($p['price']) . ($p['compareAtPrice'] ? ' (was ' . money($p['compareAtPrice']) . ')' : '');
        $out[] = sprintf('- %s | %s | %s | %s | %s | %s | %s | %s | %s%s',
            $p['name'], $cats[$p['category']] ?? $p['category'], $cols[$p['collection']]['name'] ?? '-', $price,
            implode(' ', $p['sizes']) ?: 'one size', implode(', ', array_column($p['colors'], 'name')) ?: '-', $stock,
            $p['fit'] ?: '-', $p['shortDescription'], $p['isBestseller'] ? ' (bestseller)' : ($p['isNew'] ? ' (new)' : ''));
    }

    if ($user) {
        $out[] = "Customer: {$user['name']}, signed in.";
        $orders = q('SELECT id, order_date, status, total_price FROM orders WHERE user_id = ? ORDER BY order_date DESC LIMIT 5', [(int)$user['id']])->fetchAll();
        if (!$orders) $out[] = 'This customer has no orders yet.';
        foreach ($orders as $o) {
            $items = q('SELECT product_name, size, quantity FROM order_items WHERE order_id = ?', [(int)$o['id']])->fetchAll();
            $list = implode(', ', array_map(fn($i) => "{$i['product_name']}" . ($i['size'] ? " {$i['size']}" : '') . " x{$i['quantity']}", $items));
            $out[] = sprintf('Order %s placed %s: %s, %s, pieces: %s.', 'AU-' . str_pad((string)$o['id'], 5, '0', STR_PAD_LEFT),
                substr($o['order_date'], 0, 10), $o['status'], money((float)$o['total_price']), $list);
        }
    } else {
        $out[] = 'The visitor is not signed in. For order questions, ask them to sign in; their orders are then on the account page.';
    }
    return implode("\n", $out);
}

/**
 * What the Analyst knows, by topic: sales, the order queue, stock (with days of cover from the
 * last 30 days of sales) and customers. Real figures from the database, never estimates.
 */
function admin_report(): array
{
    [$s30, $e30] = range_bounds('30d');
    [$s7, $e7] = range_bounds('7d');
    $k30 = kpis($s30, $e30);
    $k7 = kpis($s7, $e7);
    $today = q("SELECT COUNT(*) n, COALESCE(SUM(total_price), 0) r FROM orders WHERE status <> 'Cancelled' AND DATE(order_date) = CURDATE()")->fetch();
    $queue = q("SELECT status, COUNT(*) n FROM orders WHERE status IN ('Pending', 'Processing', 'Shipped') GROUP BY status")->fetchAll(PDO::FETCH_KEY_PAIR);
    $top = top_products($s30, $e30, 5);
    $line = (int)settings()['low_stock_threshold'];

    // stock, with the pace of the last 30 days
    $rows = q("SELECT p.name, p.category, p.price, p.stock,
            COALESCE((SELECT SUM(oi.quantity) FROM order_items oi JOIN orders o ON o.id = oi.order_id
                      WHERE oi.product_id = p.id AND o.status <> 'Cancelled' AND o.order_date >= ?), 0) sold30
        FROM products p WHERE p.status = 'active' ORDER BY p.stock", [$s30])->fetchAll();
    $units = array_sum(array_column($rows, 'stock'));
    $value = array_sum(array_map(fn($r) => $r['price'] * $r['stock'], $rows));
    $out = array_filter($rows, fn($r) => (int)$r['stock'] <= 0);
    $low = array_filter($rows, fn($r) => (int)$r['stock'] > 0 && (int)$r['stock'] <= $line);
    $cover = fn($r) => $r['sold30'] > 0 ? (int)floor($r['stock'] / ($r['sold30'] / 30)) : null;
    $fast = array_filter($rows, fn($r) => (int)$r['stock'] > 0 && ($c = $cover($r)) !== null && $c < 21);
    $slow = array_filter($rows, fn($r) => (int)$r['stock'] > 0 && (int)$r['sold30'] === 0);
    $byCat = [];
    foreach ($rows as $r) $byCat[$r['category']] = ($byCat[$r['category']] ?? 0) + (int)$r['stock'];
    $name = fn($r) => "{$r['name']} ({$r['stock']} left" . (($c = $cover($r)) !== null ? ", about $c days at the current pace" : '') . ')';

    // customers
    $accounts = q("SELECT COUNT(*) total, SUM(status = 'blocked') blocked,
            SUM(created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) new7, SUM(created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) new30
        FROM users WHERE role = 'user'")->fetch();
    $buyers = q("SELECT COUNT(*) buyers, SUM(n >= 2) repeaters, SUM(last < DATE_SUB(NOW(), INTERVAL 90 DAY)) dormant
        FROM (SELECT user_id, COUNT(*) n, MAX(order_date) last FROM orders WHERE status <> 'Cancelled' AND user_id IS NOT NULL GROUP BY user_id) b")->fetch();
    $best = q("SELECT u.name, COUNT(o.id) n, SUM(o.total_price) spent FROM orders o JOIN users u ON u.id = o.user_id
        WHERE o.status <> 'Cancelled' GROUP BY u.id ORDER BY spent DESC LIMIT 5")->fetchAll();
    $countries = q("SELECT country, COUNT(*) n FROM users WHERE role = 'user' AND country IS NOT NULL AND country <> '' GROUP BY country ORDER BY n DESC LIMIT 5")->fetchAll();
    $repeat = $buyers['buyers'] ? round($buyers['repeaters'] / $buyers['buyers'] * 100) : 0;

    return [
        'sales' => [
            'Generated: ' . date('Y-m-d H:i') . ' (store time).',
            sprintf('Today: %d orders, %s revenue.', $today['n'], money((float)$today['r'])),
            sprintf('Last 7 days: %s revenue, %d orders, average order %s.', money($k7['revenue']), $k7['orders'], money($k7['aov'])),
            sprintf('Last 30 days: %s revenue, %d orders, average order %s, %d units sold.', money($k30['revenue']), $k30['orders'], money($k30['aov']), $k30['units']),
            'Top pieces, last 30 days: ' . ($top ? implode(', ', array_map(fn($p) => "{$p['name']} ({$p['units']} sold, " . money($p['revenue']) . ')', $top)) : 'no sales') . '.',
        ],
        'queue' => [
            sprintf('Order queue: %d pending (to confirm), %d processing (to pack), %d shipped (on the way).', $queue['Pending'] ?? 0, $queue['Processing'] ?? 0, $queue['Shipped'] ?? 0),
        ],
        'stock' => [
            sprintf('Stock: %d units across %d active pieces, worth %s at retail. Low-stock line: %d.', $units, count($rows), money($value), $line),
            'Sold out: ' . ($out ? implode(', ', array_column($out, 'name')) : 'nothing') . '.',
            'At or below the line: ' . ($low ? implode(', ', array_map($name, $low)) : 'nothing') . '.',
            'Selling fast (under 3 weeks of cover): ' . ($fast ? implode(', ', array_map($name, $fast)) : 'nothing') . '.',
            'No sales in 30 days but in stock: ' . ($slow ? implode(', ', array_map(fn($r) => "{$r['name']} ({$r['stock']})", $slow)) : 'nothing') . '.',
            'Units on hand by category: ' . implode(', ', array_map(fn($c, $n) => "$c $n", array_keys($byCat), $byCat)) . '.',
        ],
        'customers' => [
            sprintf('Customers: %d accounts (%d blocked); %d signed up in the last 7 days, %d in the last 30.', $accounts['total'], $accounts['blocked'], $accounts['new7'], $accounts['new30']),
            sprintf('Buyers: %d have ordered; %d%% ordered more than once; %d have not ordered in 90+ days. Last 30 days: %d new and %d returning buyers.',
                $buyers['buyers'], $repeat, $buyers['dormant'], $k30['newCustomers'], $k30['returningCustomers']),
            'Best customers (lifetime): ' . ($best ? implode(', ', array_map(fn($c) => "{$c['name']} ({$c['n']} orders, " . money((float)$c['spent']) . ')', $best)) : 'none yet') . '.',
            'Where customers are: ' . ($countries ? implode(', ', array_map(fn($c) => "{$c['country']} {$c['n']}", $countries)) : 'not recorded') . '.',
        ],
    ];
}

/** The Analyst's context for the AI: every topic. */
function admin_facts(): string
{
    return implode("\n", array_merge(...array_values(admin_report())));
}

/** The Analyst while the AI service is unavailable: the matching section of the live report. */
function admin_basic_answer(string $question): array
{
    $r = admin_report();
    $t = mb_strtolower($question);
    $has = fn(string ...$w) => (bool)array_filter($w, fn($x) => str_contains($t, $x));
    $topics = [];
    if ($has('stock', 'inventory', 'sold out', 'restock', 'low')) $topics[] = 'stock';
    if ($has('customer', 'user', 'client', 'signup', 'sign up', 'account', 'buyer')) $topics[] = 'customers';
    if ($has('order', 'pack', 'queue', 'ship', 'pending')) $topics[] = 'queue';
    if ($has('sale', 'revenue', 'sold', 'top', 'best', 'month', 'week', 'today', 'money')) $topics[] = 'sales';
    if (!$topics) $topics = ['sales', 'queue', 'stock', 'customers'];
    $lines = array_merge(...array_map(fn($k) => array_values(array_filter($r[$k], fn($l) => !str_starts_with($l, 'Generated'))), array_unique($topics)));
    return ['reply' => implode("\n", $lines), 'quickReplies' => ['Stock report', 'Customer overview', 'Sales this month', 'Orders to pack'], 'products' => []];
}

/** Straight answers from the store's own data, used while the AI service is unavailable. */
function basic_answer(string $question, ?array $user): array
{
    $s = settings();
    $t = mb_strtolower($question);
    $has = fn(string ...$words) => (bool)array_filter($words, fn($w) => str_contains($t, $w));
    $chips = ['Shipping & returns', 'Help me pick a size', 'Track my order', "What's new?"];
    $say = fn(string $reply, array $products = []) => ['reply' => $reply, 'quickReplies' => $chips, 'products' => $products];
    $pieces = q("SELECT slug, name, category, collection, price, meta, released_at FROM products WHERE status = 'active'")->fetchAll();

    if ($has('order', 'track', 'commande', 'parcel', 'package')) {
        if (!$user) return $say('Sign in and your orders show on your account page, with every step from packing to delivery.');
        $o = q('SELECT id, status, order_date FROM orders WHERE user_id = ? ORDER BY order_date DESC LIMIT 1', [(int)$user['id']])->fetch();
        return $say($o
            ? sprintf('Your latest order, AU-%05d from %s, is %s. Every change also lands in your inbox on the site.', $o['id'], date('j M', strtotime($o['order_date'])), strtolower($o['status']))
            : 'You have no orders yet. Once you order, you can follow it from your account page.');
    }
    if ($has('ship', 'deliver', 'livraison', 'how long', 'country')) {
        return $say(sprintf('Shipping is %s, free from %s. Delivery takes 2-3 working days to France, Belgium, the Netherlands, Luxembourg and Germany, 3-5 to the rest of Europe we serve, and 4-7 to Tunisia and Morocco. Orders leave the studio within one working day.',
            money((float)$s['shipping_fee']), money((float)$s['free_shipping_threshold'])));
    }
    if ($has('return', 'refund', 'exchange', 'retour')) {
        return $say("Returns are free within 30 days of delivery, unworn and with tags. Write to {$s['store_email']} with your order number and we send the label.");
    }
    if ($has('pay', 'card', 'cash', 'paiement')) {
        return $say('You pay on delivery, in cash or by card at the door. Nothing is charged online.');
    }
    if ($has('size', 'fit', 'taille')) {
        return $say('Tops (chest width / length, cm): S 58/70, M 61/72, L 64/74, XL 67/76. Pants (waist, cm): S 76, M 80, L 84, XL 88. Oversized pieces are cut roomy: take your usual size for the full drape, one down for a cleaner line. Each piece’s page also has a size guide.');
    }
    if ($has('new', 'latest', 'nouveau', 'drop')) {
        usort($pieces, fn($a, $b) => strcmp($b['released_at'], $a['released_at']));
        $top = array_slice($pieces, 0, 3);
        return $say('Newest in: ' . implode(', ', array_map(fn($p) => "{$p['name']} (" . money((float)$p['price']) . ')', $top)) . '.', array_column($top, 'slug'));
    }

    // otherwise look for pieces that match the words in the question
    $alias = ['tee' => 't-shirts', 'tshirt' => 't-shirts', 'shirt' => 't-shirts', 'jacket' => 'jackets', 'coat' => 'jackets', 'hoodie' => 'hoodies', 'sweat' => 'hoodies', 'pant' => 'pants', 'trouser' => 'pants', 'jogger' => 'pants'];
    $words = array_filter(preg_split('/[^\p{L}\p{N}-]+/u', $t), fn($w) => mb_strlen($w) > 2);
    $scored = [];
    foreach ($pieces as $p) {
        $m = meta_of($p);
        $hay = mb_strtolower(implode(' ', [$p['name'], $p['category'], $p['collection'], implode(' ', $m['tags'] ?? []), implode(' ', array_column($m['colors'] ?? [], 'name'))]));
        $score = 0;
        foreach ($words as $w) {
            foreach ($alias as $k => $cat) if (str_starts_with($w, $k) && $p['category'] === $cat) $score += 2;
            if (str_contains($hay, rtrim($w, 's'))) $score++;
        }
        if ($score) $scored[] = [$score, $p];
    }
    usort($scored, fn($a, $b) => $b[0] <=> $a[0]);
    $top = array_slice(array_column($scored, 1), 0, 3);
    if ($top) return $say('Here is what fits that: ' . implode(', ', array_map(fn($p) => "{$p['name']} (" . money((float)$p['price']) . ')', $top)) . '.', array_column($top, 'slug'));

    return $say("I can help with shipping, returns, payment, sizes, your orders and the pieces in the store. For anything else, write to {$s['store_email']}.");
}
