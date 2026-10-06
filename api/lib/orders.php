<?php
/* =====================================================================
   Pricing, promotions and order status changes. Shared by checkout
   (customers) and the admin; the browser never decides a price.
   ===================================================================== */

const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

/**
 * Re-prices a bag against the database.
 * $items: [{id, qty, size?, color?}] · returns lines, totals, the applied promotion and per-line problems.
 */
function price_cart(array $items, string $promoCode = '', ?int $userId = null, bool $lock = false): array
{
    $lines = [];
    $problems = [];
    $want = []; // total quantity per product across lines (same piece in two sizes)
    $ids = array_values(array_unique(array_filter(array_map(fn($i) => (int)($i['id'] ?? 0), $items))));
    $rows = [];
    if ($ids) {
        $in = implode(',', array_fill(0, count($ids), '?'));
        $sql = "SELECT * FROM products WHERE id IN ($in)" . ($lock ? ' FOR UPDATE' : '');
        foreach (q($sql, $ids)->fetchAll() as $r) $rows[(int)$r['id']] = $r;
    }
    foreach (array_slice($items, 0, 40) as $i) {
        $id = (int)($i['id'] ?? 0);
        $qty = max(1, min(10, (int)($i['qty'] ?? 1)));
        $p = $rows[$id] ?? null;
        $key = $id . '|' . ($i['size'] ?? '') . '|' . ($i['color'] ?? '');
        if (!$p || $p['status'] !== 'active') { $problems[] = ['key' => $key, 'message' => 'This piece is no longer available.']; continue; }
        $m = meta_of($p);
        $sizes = $m['sizes'] ?? [];
        $size = (string)($i['size'] ?? '');
        if ($sizes && !in_array($size, $sizes, true)) { $problems[] = ['key' => $key, 'message' => 'Choose a size for ' . $p['name'] . '.']; continue; }
        $colors = array_column($m['colors'] ?? [], 'name');
        $color = (string)($i['color'] ?? '');
        if ($colors && !in_array($color, $colors, true)) $color = $colors[0];
        $want[$id] = ($want[$id] ?? 0) + $qty;
        $lines[] = [
            'key' => $key,
            'productId' => $id,
            'slug' => $p['slug'],
            'name' => $p['name'],
            'sku' => $p['sku'],
            'size' => $size ?: null,
            'color' => $color ?: null,
            'qty' => $qty,
            'price' => (float)$p['price'],
            'lineTotal' => round((float)$p['price'] * $qty, 2),
            'stock' => (int)$p['stock'],
        ];
    }
    foreach ($want as $id => $n) {
        $stock = (int)$rows[$id]['stock'];
        if ($n > $stock) {
            $problems[] = ['productId' => $id, 'message' => $stock > 0
                ? "Only $stock left of {$rows[$id]['name']}. Lower the quantity to continue."
                : "{$rows[$id]['name']} just sold out."];
        }
    }

    $subtotal = round(array_sum(array_column($lines, 'lineTotal')), 2);
    $promo = null;
    $promoError = null;
    $discount = 0.0;
    if ($promoCode !== '' && $lines) {
        [$promo, $promoError] = find_promotion($promoCode, $subtotal, $userId);
        if ($promo) {
            $discount = $promo['type'] === 'percent'
                ? round($subtotal * (float)$promo['value'] / 100, 2)
                : min((float)$promo['value'], $subtotal);
        }
    }
    $s = settings();
    $after = $subtotal - $discount;
    $shipping = (!$lines || $after >= (float)$s['free_shipping_threshold']) ? 0.0 : (float)$s['shipping_fee'];

    return [
        'lines' => $lines,
        'problems' => $problems,
        'subtotal' => $subtotal,
        'discount' => $discount,
        'shipping' => $shipping,
        'total' => round($after + $shipping, 2),
        'promo' => $promo ? ['code' => $promo['code'], 'description' => $promo['description'], 'type' => $promo['type'], 'value' => (float)$promo['value']] : null,
        'promoError' => $promoError,
        'freeShippingThreshold' => (float)$s['free_shipping_threshold'],
    ];
}

/** @return array{0: ?array, 1: ?string} the promotion row, or an explanation of why the code can't be used */
function find_promotion(string $code, float $subtotal, ?int $userId): array
{
    $p = q('SELECT * FROM promotions WHERE code = ?', [strtoupper(trim($code))])->fetch();
    if (!$p || !$p['active']) return [null, 'That code isn’t valid.'];
    $now = time();
    if ($p['starts_at'] && strtotime($p['starts_at']) > $now) return [null, 'That code isn’t active yet.'];
    if ($p['ends_at'] && strtotime($p['ends_at']) < $now) return [null, 'That code has expired.'];
    if ($subtotal < (float)$p['min_subtotal']) return [null, 'This code works on orders over ' . money((float)$p['min_subtotal']) . '.'];
    if ($p['usage_limit'] !== null) {
        $used = (int)q("SELECT COUNT(*) FROM orders WHERE promo_code = ? AND status <> 'Cancelled'", [$p['code']])->fetchColumn();
        if ($used >= (int)$p['usage_limit']) return [null, 'This code has been fully used.'];
    }
    if ($p['new_customers_only'] && $userId) {
        $prior = (int)q("SELECT COUNT(*) FROM orders WHERE user_id = ? AND status <> 'Cancelled'", [$userId])->fetchColumn();
        if ($prior > 0) return [null, 'This code is for a first order.'];
    }
    return [$p, null];
}

function order_event(int $orderId, string $status, ?string $note = null): void
{
    q('INSERT INTO order_events (order_id, status, note) VALUES (?, ?, ?)', [$orderId, $status, $note]);
}

function stock_move(int $productId, int $delta, string $reason, ?string $note = null): void
{
    $before = (int)q('SELECT stock FROM products WHERE id = ?', [$productId])->fetchColumn();
    q('UPDATE products SET stock = GREATEST(0, stock + ?) WHERE id = ?', [$delta, $productId]);
    $after = (int)q('SELECT stock FROM products WHERE id = ?', [$productId])->fetchColumn();
    // back in stock: everyone who saved the piece hears about it
    if ($before === 0 && $after > 0 && in_array($reason, ['restock', 'adjust', 'correction', 'return'], true)) {
        $p = q('SELECT name, slug FROM products WHERE id = ?', [$productId])->fetch();
        foreach (q('SELECT user_id FROM wishlist_items WHERE product_id = ?', [$productId])->fetchAll(PDO::FETCH_COLUMN) as $uid) {
            notify((int)$uid, "Back in stock: {$p['name']}", "{$p['name']}, which you saved, is available again. Sizes go quickly after a restock.");
        }
    }
    $admin = current_user();
    q('INSERT INTO inventory_log (product_id, delta, stock_after, reason, note, admin_id) VALUES (?, ?, ?, ?, ?, ?)',
        [$productId, $delta, $after, $reason, $note, ($admin && $admin['role'] === 'admin') ? $admin['id'] : null]);
}

/** Moves an order to a new status: logs it, keeps stock and payment in step, tells the customer. */
function change_order_status(int $orderId, string $status): array
{
    if (!in_array($status, ORDER_STATUSES, true)) fail('Unknown status.', 422);
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $o = q('SELECT * FROM orders WHERE id = ? FOR UPDATE', [$orderId])->fetch();
        if (!$o) { $pdo->rollBack(); fail('Order not found.', 404); }
        $from = $o['status'];
        if ($from === $status) { $pdo->rollBack(); return $o; }

        // cancelling puts the pieces back on the shelf; un-cancelling takes them again
        if ($status === 'Cancelled' || $from === 'Cancelled') {
            $sign = $status === 'Cancelled' ? 1 : -1;
            foreach (q('SELECT product_id, quantity FROM order_items WHERE order_id = ? AND product_id IS NOT NULL', [$orderId])->fetchAll() as $it) {
                stock_move((int)$it['product_id'], $sign * (int)$it['quantity'], $sign > 0 ? 'cancel' : 'reinstate', order_number($orderId));
            }
        }
        $payment = match ($status) { 'Delivered' => 'Paid', 'Cancelled' => 'Void', default => 'Due' };
        q('UPDATE orders SET status = ?, payment_status = ? WHERE id = ?', [$status, $payment, $orderId]);
        order_event($orderId, $status);

        $ref = order_number($orderId);
        $messages = [
            'Pending' => "Order $ref is back to pending. We'll update you as soon as it moves.",
            'Processing' => "Order $ref is being packed at the studio.",
            'Shipped' => "Order $ref has left the studio and is on its way to you.",
            'Delivered' => "Order $ref was delivered. We hope it fits the way it should.",
            'Cancelled' => "Order $ref was cancelled. Nothing will be charged. Reply to this message if that's unexpected.",
        ];
        if ($o['user_id']) notify((int)$o['user_id'], "Order $ref · $status", $messages[$status]);
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        throw $e;
    }
    return q('SELECT * FROM orders WHERE id = ?', [$orderId])->fetch();
}

/** An order with its lines and timeline, as both the account pages and the admin show it. */
function load_order(int $id): ?array
{
    $o = q('SELECT o.*, u.name customer_name, u.email customer_email, u.is_demo customer_demo
        FROM orders o LEFT JOIN users u ON u.id = o.user_id WHERE o.id = ?', [$id])->fetch();
    if (!$o) return null;
    $items = q('SELECT oi.*, p.slug, p.meta, p.image FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ? ORDER BY oi.id', [$id])->fetchAll();
    $events = q('SELECT status, note, created_at FROM order_events WHERE order_id = ? ORDER BY created_at, id', [$id])->fetchAll();
    return shape_order($o, $items, $events);
}

/** The order reference customers and staff see everywhere: AU-00042. */
function order_number(int $id): string
{
    return 'AU-' . str_pad((string)$id, 5, '0', STR_PAD_LEFT);
}

function shape_order(array $o, array $items = [], array $events = []): array
{
    return [
        'id' => (int)$o['id'],
        'number' => order_number((int)$o['id']),
        'date' => $o['order_date'],
        'status' => $o['status'] ?: 'Pending',
        'paymentStatus' => $o['payment_status'] ?? 'Due',
        'paymentMethod' => $o['payment_method'] ?? 'Pay on delivery',
        'subtotal' => (float)($o['subtotal'] ?? $o['total_price']),
        'discount' => (float)($o['discount'] ?? 0),
        'shipping' => (float)($o['shipping_fee'] ?? 0),
        'total' => (float)$o['total_price'],
        'promoCode' => $o['promo_code'] ?? null,
        'customer' => isset($o['customer_name']) ? [
            'id' => $o['user_id'] !== null ? (int)$o['user_id'] : null,
            'name' => $o['customer_name'] ?? 'Deleted account',
            'email' => $o['customer_email'] ?? null,
        ] : null,
        'shipTo' => [
            'name' => $o['ship_name'] ?? null,
            'line1' => $o['ship_line1'] ?? null,
            'city' => $o['ship_city'] ?? null,
            'postal' => $o['ship_postal'] ?? null,
            'country' => $o['ship_country'] ?? null,
            'phone' => $o['ship_phone'] ?? null,
        ],
        'isDemo' => (bool)($o['is_demo'] ?? false),
        'items' => array_map(function ($it) {
            $img = meta_of($it)['images'][0] ?? null;
            return [
                'productId' => $it['product_id'] !== null ? (int)$it['product_id'] : null,
                'slug' => $it['slug'] ?? null,
                'name' => $it['product_name'],
                'sku' => $it['sku'] ?? null,
                'size' => $it['size'] ?? null,
                'color' => $it['color'] ?? null,
                'qty' => (int)$it['quantity'],
                'price' => (float)$it['price'],
                'image' => $img ? image_entry($img, $it['product_name']) : null,
            ];
        }, $items),
        'events' => array_map(fn($e) => ['status' => $e['status'], 'note' => $e['note'], 'date' => $e['created_at']], $events),
    ];
}
