<?php
/* =====================================================================
   POST api/checkout.php { action: 'quote', items, promo }
     → the bag re-priced by the server (works signed out too)
   POST api/checkout.php { action: 'place', items, promo, shipping }
     → creates the order (signed-in customers), in one transaction:
       stock is locked, checked, decremented and logged.
   ===================================================================== */
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/catalog.php';
require __DIR__ . '/lib/orders.php';

require_post();
$items = is_array(input('items')) ? input('items') : [];
$promo = str_in('promo', 40);

switch (action()) {
    case 'quote':
        $u = current_user();
        ok(['quote' => price_cart($items, $promo, $u ? (int)$u['id'] : null)]);

    case 'place':
        $u = require_user();
        if (!$items) fail('Your bag is empty.', 422);
        $ship = is_array(input('shipping')) ? input('shipping') : [];
        $clean = fn($k, $max) => mb_substr(trim((string)($ship[$k] ?? '')), 0, $max);
        $to = ['name' => $clean('name', 120), 'line1' => $clean('line1', 180), 'city' => $clean('city', 80),
               'postal' => $clean('postal', 20), 'country' => $clean('country', 80), 'phone' => $clean('phone', 30)];
        foreach (['name' => 'full name', 'line1' => 'street address', 'city' => 'city', 'postal' => 'postal code', 'country' => 'country'] as $k => $label) {
            if ($to[$k] === '') fail("Add your $label.", 422, 'shipping', ['field' => $k]);
        }

        $pdo = db();
        $pdo->beginTransaction();
        try {
            $quote = price_cart($items, $promo, (int)$u['id'], true);
            if ($quote['problems']) {
                $pdo->rollBack();
                fail($quote['problems'][0]['message'], 409, 'cart', ['quote' => $quote]);
            }
            if (!$quote['lines']) { $pdo->rollBack(); fail('Your bag is empty.', 422); }
            if ($promo !== '' && !$quote['promo']) { $pdo->rollBack(); fail($quote['promoError'] ?? 'That code can’t be used.', 422, 'promo'); }

            q('INSERT INTO orders (user_id, total_price, subtotal, discount, shipping_fee, promo_code, status, payment_method, payment_status,
                    ship_name, ship_line1, ship_city, ship_postal, ship_country, ship_phone)
               VALUES (?, ?, ?, ?, ?, ?, \'Pending\', \'Pay on delivery\', \'Due\', ?, ?, ?, ?, ?, ?)', [
                $u['id'], $quote['total'], $quote['subtotal'], $quote['discount'], $quote['shipping'], $quote['promo']['code'] ?? null,
                $to['name'], $to['line1'], $to['city'], $to['postal'], $to['country'], $to['phone'] ?: null,
            ]);
            $orderId = (int)$pdo->lastInsertId();
            foreach ($quote['lines'] as $l) {
                q('INSERT INTO order_items (order_id, product_id, product_name, sku, size, color, price, quantity) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
                    [$orderId, $l['productId'], $l['name'], $l['sku'], $l['size'], $l['color'], $l['price'], $l['qty']]);
                stock_move($l['productId'], -$l['qty'], 'sale', order_number($orderId));
            }
            order_event($orderId, 'Pending', 'Order placed');
            if (empty($u['city'])) q('UPDATE users SET city = ?, country = ? WHERE id = ?', [$to['city'], $to['country'], $u['id']]);
            notify((int)$u['id'], 'Order ' . order_number($orderId) . ' confirmed', 'Thank you. Your order of ' . money($quote['total']) . ' is in. We pack within one working day and you pay when it arrives.');
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
        ok(['order' => load_order($orderId)]);

    default:
        fail('Unknown action.', 404);
}
