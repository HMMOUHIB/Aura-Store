<?php
/* =====================================================================
   api/account.php — the signed-in customer's own data.
   GET  ?action=overview | orders | order&id= | inbox | wishlist
   POST { action: profile | password | read | read_all | wish | unwish | wish_merge | review }
   ===================================================================== */
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/catalog.php';
require __DIR__ . '/lib/orders.php';

$u = require_user();
$uid = (int)$u['id'];
$act = action();
if (!in_array($act, ['overview', 'orders', 'order', 'inbox', 'wishlist'], true)) require_post();

switch ($act) {

    case 'overview':
        $stats = q("SELECT COUNT(*) orders, COALESCE(SUM(total_price), 0) spent, MIN(order_date) first_order
            FROM orders WHERE user_id = ? AND status <> 'Cancelled'", [$uid])->fetch();
        $latest = q('SELECT id FROM orders WHERE user_id = ? ORDER BY order_date DESC LIMIT 1', [$uid])->fetchColumn();
        ok([
            'user' => public_user($u),
            'memberSince' => $u['created_at'],
            'orders' => (int)$stats['orders'],
            'spent' => (float)$stats['spent'],
            'latestOrder' => $latest ? load_order((int)$latest) : null,
            'unread' => unread_count($uid),
            'wishlist' => wishlist_ids($uid),
        ]);

    case 'orders':
        $orders = q('SELECT * FROM orders WHERE user_id = ? ORDER BY order_date DESC, id DESC', [$uid])->fetchAll();
        $ids = array_column($orders, 'id');
        $itemsBy = [];
        if ($ids) {
            $in = implode(',', array_map('intval', $ids));
            foreach (q("SELECT oi.*, p.slug, p.meta, p.image FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id WHERE oi.order_id IN ($in) ORDER BY oi.id")->fetchAll() as $it) {
                $itemsBy[$it['order_id']][] = $it;
            }
        }
        ok(['orders' => array_map(fn($o) => shape_order($o, $itemsBy[$o['id']] ?? []), $orders)]);

    case 'order':
        $id = (int)input('id', 0);
        $owner = q('SELECT user_id FROM orders WHERE id = ?', [$id])->fetchColumn();
        if ((int)$owner !== $uid) fail('We couldn’t find that order on your account.', 404, 'not_found');
        ok(['order' => load_order($id)]);

    case 'inbox':
        $rows = q('SELECT n.id, n.title, n.message, n.created_at, n.user_id,
                CASE WHEN n.user_id IS NULL THEN (r.user_id IS NOT NULL) ELSE n.is_read END AS is_read
            FROM notifications n
            LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = :uid3
            WHERE ' . INBOX_WHERE . ' ORDER BY n.created_at DESC, n.id DESC LIMIT 60',
            ['uid' => $uid, 'uid2' => $uid, 'uid3' => $uid])->fetchAll();
        ok(['messages' => array_map(fn($n) => [
            'id' => (int)$n['id'], 'title' => $n['title'], 'message' => $n['message'], 'date' => $n['created_at'],
            'read' => (bool)$n['is_read'], 'broadcast' => $n['user_id'] === null,
        ], $rows), 'unread' => unread_count($uid)]);

    case 'read':
        mark_read($uid, (int)input('id', 0));
        ok(['unread' => unread_count($uid)]);

    case 'read_all':
        q('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [$uid]);
        q('INSERT IGNORE INTO notification_reads (notification_id, user_id)
           SELECT n.id, :uid FROM notifications n WHERE n.user_id IS NULL AND n.created_at >= (SELECT created_at FROM users WHERE id = :uid2)',
           ['uid' => $uid, 'uid2' => $uid]);
        ok(['unread' => 0]);

    case 'profile':
        $name = str_in('name', 100);
        $email = strtolower(str_in('email', 150));
        if (mb_strlen($name) < 2) fail('Tell us your name.', 422, null, ['field' => 'name']);
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail('That email address doesn’t look right.', 422, null, ['field' => 'email']);
        if (q('SELECT 1 FROM users WHERE email = ? AND id <> ?', [$email, $uid])->fetchColumn()) fail('Another account already uses this email.', 409, null, ['field' => 'email']);
        q('UPDATE users SET name = ?, email = ?, city = ?, country = ? WHERE id = ?',
            [$name, $email, str_in('city', 80) ?: null, str_in('country', 80) ?: null, $uid]);
        $_SESSION['user_name'] = $name;
        $_SESSION['user_email'] = $email;
        ok(['user' => public_user(q('SELECT * FROM users WHERE id = ?', [$uid])->fetch())]);

    case 'password':
        $current = (string)input('current', '');
        $new = (string)input('new', '');
        if (strlen($new) < 8) fail('Use at least 8 characters.', 422, null, ['field' => 'new']);
        $hash = q('SELECT password FROM users WHERE id = ?', [$uid])->fetchColumn();
        if (!password_verify($current, (string)$hash)) fail('Your current password isn’t right.', 422, null, ['field' => 'current']);
        q('UPDATE users SET password = ? WHERE id = ?', [password_hash($new, PASSWORD_DEFAULT), $uid]);
        ok();

    case 'wishlist':
        ok(['ids' => wishlist_ids($uid)]);

    case 'wish':
    case 'unwish':
        $pid = (int)input('productId', 0);
        if ($act === 'wish') q('INSERT IGNORE INTO wishlist_items (user_id, product_id) SELECT ?, id FROM products WHERE id = ?', [$uid, $pid]);
        else q('DELETE FROM wishlist_items WHERE user_id = ? AND product_id = ?', [$uid, $pid]);
        ok(['ids' => wishlist_ids($uid)]);

    case 'wish_merge': // pieces saved while signed out join the account's list
        $ids = array_slice(array_filter(array_map('intval', (array)input('ids', []))), 0, 100);
        foreach ($ids as $pid) q('INSERT IGNORE INTO wishlist_items (user_id, product_id) SELECT ?, id FROM products WHERE id = ?', [$uid, $pid]);
        ok(['ids' => wishlist_ids($uid)]);

    case 'review':
        $pid = (int)input('productId', 0);
        $rating = (int)input('rating', 0);
        $title = str_in('title', 120);
        $text = str_in('body', 2000);
        $fit = in_array(input('fit'), ['small', 'true', 'large'], true) ? input('fit') : null;
        if ($rating < 1 || $rating > 5) fail('Choose a rating from 1 to 5.', 422, null, ['field' => 'rating']);
        if ($title === '' || mb_strlen($text) < 10) fail('Add a title and a few words about the piece.', 422, null, ['field' => 'body']);
        $orderId = q("SELECT o.id FROM orders o JOIN order_items oi ON oi.order_id = o.id
            WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'Delivered' ORDER BY o.order_date DESC LIMIT 1", [$uid, $pid])->fetchColumn();
        if (!$orderId) fail('Reviews open once the piece has been delivered to you.', 403);
        if (q('SELECT 1 FROM reviews WHERE user_id = ? AND product_id = ?', [$uid, $pid])->fetchColumn()) fail('You’ve already reviewed this piece.', 409);
        q('INSERT INTO reviews (product_id, user_id, order_id, rating, title, body, fit) VALUES (?, ?, ?, ?, ?, ?, ?)', [$pid, $uid, $orderId, $rating, $title, $text, $fit]);
        ok();

    default:
        fail('Unknown action.', 404);
}

function wishlist_ids(int $uid): array
{
    return array_map('intval', q('SELECT product_id FROM wishlist_items WHERE user_id = ? ORDER BY created_at DESC', [$uid])->fetchAll(PDO::FETCH_COLUMN));
}

function mark_read(int $uid, int $id): void
{
    $n = q('SELECT user_id FROM notifications WHERE id = ?', [$id])->fetch();
    if (!$n) return;
    if ($n['user_id'] === null) q('INSERT IGNORE INTO notification_reads (notification_id, user_id) VALUES (?, ?)', [$id, $uid]);
    elseif ((int)$n['user_id'] === $uid) q('UPDATE notifications SET is_read = 1 WHERE id = ?', [$id]);
}
