<?php
/* =====================================================================
   api/admin.php — the Aura Command Center. Admins only.
   GET  ?action=overview|analytics|products|product|collections|orders|order|
                customers|customer|inventory|promotions|settings|activity|search
   POST { action: product_save | product_delete | upload | collection_save |
          order_status | orders_bulk_status | customer_status | customer_message |
          customer_delete | stock_adjust | promo_save | promo_toggle | promo_delete |
          settings_save | team_role | broadcast | demo_load | demo_remove | export }
   ===================================================================== */
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/catalog.php';
require __DIR__ . '/lib/orders.php';
require __DIR__ . '/lib/analytics.php';

$me = require_admin();
$act = action();
$reads = ['overview', 'analytics', 'products', 'product', 'collections', 'orders', 'order', 'customers', 'customer',
          'inventory', 'promotions', 'settings', 'activity', 'search'];
if (!in_array($act, $reads, true)) require_post();

switch ($act) {

    /* ────────────────────────── overview ────────────────────────── */
    case 'overview':
        [$s, $e, $ps, $pe, $gran] = range_bounds((string)input('range', '30d'));
        $now = kpis($s, $e);
        $before = kpis($ps, $pe);
        $threshold = (int)settings()['low_stock_threshold'];
        $low = q("SELECT id, slug, name, stock, meta, image FROM products WHERE status = 'active' AND stock <= ? ORDER BY stock ASC, name LIMIT 8", [$threshold])->fetchAll();
        $recent = q('SELECT o.*, u.name customer_name, u.email customer_email FROM orders o LEFT JOIN users u ON u.id = o.user_id ORDER BY o.order_date DESC, o.id DESC LIMIT 8')->fetchAll();
        ok([
            'range' => ['start' => $s, 'end' => $e, 'granularity' => $gran],
            'kpis' => $now,
            'previous' => $before,
            'deltas' => array_map(fn($k) => delta($now[$k], $before[$k]), array_combine(array_keys($now), array_keys($now))),
            'series' => series($s, $e, $gran),
            'previousSeries' => series($ps, $pe, $gran),
            'topProducts' => top_products($s, $e, 5),
            'categories' => revenue_by('category', $s, $e),
            'lowStock' => array_map(fn($p) => ['id' => (int)$p['id'], 'slug' => $p['slug'], 'name' => $p['name'], 'stock' => (int)$p['stock'],
                'image' => ($i = meta_of($p)['images'][0] ?? null) ? image_entry($i, $p['name']) : null], $low),
            'recentOrders' => array_map(fn($o) => shape_order($o), $recent),
            'statusCounts' => status_counts(),
            'activity' => q('SELECT a.action, a.details, a.created_at, u.name FROM activity_logs a LEFT JOIN users u ON u.id = a.admin_id ORDER BY a.id DESC LIMIT 8')->fetchAll(),
            'demo' => demo_counts(),
        ]);

    /* ────────────────────────── analytics ───────────────────────── */
    case 'analytics':
        [$s, $e, $ps, $pe, $gran, $days] = range_bounds((string)input('range', '30d'), input('granularity'));
        $now = kpis($s, $e);
        $before = kpis($ps, $pe);
        $collections = revenue_by('collection', $s, $e);
        $names = q('SELECT slug, name, accent FROM collections')->fetchAll(PDO::FETCH_UNIQUE);
        foreach ($collections as &$c) { $c['name'] = $names[$c['key']]['name'] ?? ucfirst($c['key']); $c['accent'] = $names[$c['key']]['accent'] ?? null; }
        unset($c);
        $promos = q("SELECT o.promo_code code, COUNT(*) orders, SUM(o.discount) discount, SUM(o.total_price) revenue FROM orders o
            WHERE o.promo_code IS NOT NULL AND o.status <> 'Cancelled' AND o.order_date >= ? AND o.order_date < ? GROUP BY o.promo_code ORDER BY orders DESC", [$s, $e])->fetchAll();
        ok([
            'range' => ['start' => $s, 'end' => $e, 'granularity' => $gran, 'days' => $days],
            'kpis' => $now,
            'previous' => $before,
            'deltas' => array_map(fn($k) => delta($now[$k], $before[$k]), array_combine(array_keys($now), array_keys($now))),
            'series' => series($s, $e, $gran),
            'topProducts' => top_products($s, $e, 10),
            'categories' => revenue_by('category', $s, $e),
            'collections' => $collections,
            'funnel' => funnel($s, $e),
            'geography' => geography($s, $e),
            'sizes' => sizes_sold($s, $e),
            'promotions' => array_map(fn($p) => ['code' => $p['code'], 'orders' => (int)$p['orders'], 'discount' => round((float)$p['discount'], 2), 'revenue' => round((float)$p['revenue'], 2)], $promos),
        ]);

    /* ────────────────────────── products ────────────────────────── */
    case 'products':
        $ctx = catalog_context();
        $agg = q("SELECT oi.product_id, SUM(oi.quantity) units, SUM(oi.quantity * oi.price) revenue FROM order_items oi JOIN orders o ON o.id = oi.order_id
            WHERE o.status <> 'Cancelled' GROUP BY oi.product_id")->fetchAll(PDO::FETCH_UNIQUE);
        $rows = q('SELECT * FROM products ORDER BY created_at DESC, id DESC')->fetchAll();
        ok(['products' => array_map(function ($r) use ($ctx, $agg) {
            $p = shape_product($r, $ctx);
            $p['unitsSold'] = (int)($agg[$r['id']]['units'] ?? 0);
            $p['revenue'] = round((float)($agg[$r['id']]['revenue'] ?? 0), 2);
            $p['isDemo'] = (bool)$r['is_demo'];
            $p['createdAt'] = $r['created_at'];
            return $p;
        }, $rows), 'categories' => categories(), 'collections' => q('SELECT slug, name FROM collections ORDER BY sort')->fetchAll()]);

    case 'product':
        $r = q('SELECT * FROM products WHERE id = ?', [(int)input('id')])->fetch();
        if (!$r) fail('Product not found.', 404);
        $p = shape_product($r, catalog_context());
        $m = meta_of($r);
        $p['raw'] = ['images' => $m['images'] ?? ($r['image'] ? [$r['image']] : []), 'video' => $m['video'] ?? null];
        $p['history'] = q('SELECT delta, stock_after, reason, note, created_at FROM inventory_log WHERE product_id = ? ORDER BY id DESC LIMIT 12', [$r['id']])->fetchAll();
        $p['unitsSold'] = (int)q("SELECT COALESCE(SUM(oi.quantity),0) FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.status <> 'Cancelled' AND oi.product_id = ?", [$r['id']])->fetchColumn();
        ok(['product' => $p, 'categories' => categories(), 'collections' => q('SELECT slug, name FROM collections ORDER BY sort')->fetchAll()]);

    case 'product_save':
        $id = (int)input('id', 0);
        $name = str_in('name', 150);
        if ($name === '') fail('Give the product a name.', 422, null, ['field' => 'name']);
        $price = (float)input('price', 0);
        if ($price <= 0) fail('Set a price above zero.', 422, null, ['field' => 'price']);
        $compare = input('compareAtPrice');
        $compare = ($compare === null || $compare === '' || (float)$compare <= $price) ? null : (float)$compare;
        $slug = slugify(str_in('slug', 160) ?: $name);
        $clash = q('SELECT id FROM products WHERE slug = ? AND id <> ?', [$slug, $id])->fetchColumn();
        if ($clash) $slug .= '-' . substr(bin2hex(random_bytes(2)), 0, 4);
        $sku = strtoupper(str_in('sku', 40)) ?: null;
        if ($sku && q('SELECT 1 FROM products WHERE sku = ? AND id <> ?', [$sku, $id])->fetchColumn()) fail('Another product already uses this SKU.', 409, null, ['field' => 'sku']);
        $status = in_array(input('status'), ['active', 'draft', 'archived'], true) ? input('status') : 'draft';
        $list = fn($k) => array_values(array_filter(array_map(fn($v) => mb_substr(trim((string)$v), 0, 200), (array)input($k, [])), 'strlen'));
        $colors = [];
        foreach ((array)input('colors', []) as $c) {
            $n = mb_substr(trim((string)($c['name'] ?? '')), 0, 40);
            $h = preg_match('/^#[0-9a-f]{6}$/i', (string)($c['hex'] ?? '')) ? $c['hex'] : '#1a1a1d';
            if ($n !== '') $colors[] = ['name' => $n, 'hex' => $h];
        }
        $images = array_values(array_filter(array_map(fn($p) => ltrim(trim((string)$p), '/'), (array)input('images', [])),
            fn($p) => preg_match('#^(media|uploads|Assets)/[\w./-]+$#', $p)));
        $meta = [
            'shortDescription' => str_in('shortDescription', 200),
            'colors' => $colors,
            'sizes' => $list('sizes'),
            'fit' => str_in('fit', 200) ?: null,
            'material' => str_in('material', 255) ?: null,
            'details' => $list('details'),
            'care' => $list('care'),
            'tags' => $list('tags'),
            'badge' => str_in('badge', 30) ?: null,
            'images' => $images,
            'video' => preg_match('#^media/[\w./-]+$#', (string)input('video', '')) ? input('video') : null,
        ];
        $fields = [
            'name' => $name, 'slug' => $slug, 'sku' => $sku, 'category' => str_in('category', 50) ?: null,
            'collection' => str_in('collection', 60) ?: null, 'price' => $price, 'compare_at_price' => $compare,
            'status' => $status, 'featured' => input('featured') ? 1 : 0, 'description' => str_in('description', 5000),
            'image' => $images[0] ?? null, 'released_at' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)input('releasedAt')) ? input('releasedAt') : date('Y-m-d'),
        ];
        $stock = max(0, (int)input('stock', 0));
        if ($id) {
            $old = q('SELECT * FROM products WHERE id = ?', [$id])->fetch();
            if (!$old) fail('Product not found.', 404);
            $oldMeta = meta_of($old);
            $fields['meta'] = json_encode($meta + $oldMeta, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            $set = implode(', ', array_map(fn($k) => "$k = ?", array_keys($fields)));
            q("UPDATE products SET $set WHERE id = ?", [...array_values($fields), $id]);
            if ($stock !== (int)$old['stock']) stock_move($id, $stock - (int)$old['stock'], 'adjust', 'Edited in the product editor');
            log_admin('Update product', "$name (#$id)");
        } else {
            $fields['meta'] = json_encode($meta, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            $fields['stock'] = 0;
            $cols = implode(', ', array_keys($fields));
            $qs = implode(', ', array_fill(0, count($fields), '?'));
            q("INSERT INTO products ($cols) VALUES ($qs)", array_values($fields));
            $id = (int)db()->lastInsertId();
            if ($stock > 0) stock_move($id, $stock, 'restock', 'Opening stock');
            if ($status === 'active') notify(null, "New in: $name", "$name (" . money($price) . ') just went up in the store.');
            log_admin('Add product', "$name (#$id)");
        }
        $r = q('SELECT * FROM products WHERE id = ?', [$id])->fetch();
        ok(['product' => shape_product($r, catalog_context())]);

    case 'product_delete':
        $id = (int)input('id', 0);
        $p = q('SELECT id, name FROM products WHERE id = ?', [$id])->fetch();
        if (!$p) fail('Product not found.', 404);
        $sold = (int)q('SELECT COUNT(*) FROM order_items WHERE product_id = ?', [$id])->fetchColumn();
        if ($sold) { // deleting would erase it from past orders and reports
            q("UPDATE products SET status = 'archived' WHERE id = ?", [$id]);
            log_admin('Archive product', "{$p['name']} (#$id)");
            ok(['archived' => true, 'message' => "{$p['name']} appears in $sold order lines, so it was archived instead of deleted. It's hidden from the store and kept in your reports."]);
        }
        q('DELETE FROM products WHERE id = ?', [$id]);
        log_admin('Delete product', "{$p['name']} (#$id)");
        ok(['archived' => false, 'message' => "{$p['name']} was deleted."]);

    case 'upload':
        $f = $_FILES['file'] ?? null;
        if (!$f || $f['error'] !== UPLOAD_ERR_OK) fail('The upload didn’t arrive. Try a smaller file.', 422);
        if ($f['size'] > 8 * 1024 * 1024) fail('Images can be up to 8 MB.', 422);
        $types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/avif' => 'avif'];
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
        if (!isset($types[$mime])) fail('Use a JPG, PNG, WebP or AVIF image.', 422);
        $dir = AURA_ROOT . '/uploads/products';
        if (!is_dir($dir)) mkdir($dir, 0755, true);
        $name = date('Ymd') . '-' . bin2hex(random_bytes(6)) . '.' . $types[$mime];
        if (!move_uploaded_file($f['tmp_name'], "$dir/$name")) fail('The image couldn’t be saved on the server.', 500);
        ok(['path' => "uploads/products/$name", 'image' => image_entry("uploads/products/$name", '')]);

    /* ───────────────────────── collections ───────────────────────── */
    case 'collections':
        $rev = q("SELECT p.collection, SUM(oi.quantity * oi.price) revenue, SUM(oi.quantity) units FROM order_items oi
            JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id WHERE o.status <> 'Cancelled' GROUP BY p.collection")->fetchAll(PDO::FETCH_UNIQUE);
        $counts = q("SELECT collection, COUNT(*) FROM products WHERE status = 'active' GROUP BY collection")->fetchAll(PDO::FETCH_KEY_PAIR);
        $rows = q('SELECT * FROM collections ORDER BY sort, released_at DESC')->fetchAll();
        ok(['collections' => array_map(function ($c) use ($rev, $counts) {
            $x = shape_collection($c, array_map('intval', $counts));
            $x['id'] = (int)$c['id'];
            $x['sort'] = (int)$c['sort'];
            $x['revenue'] = round((float)($rev[$c['slug']]['revenue'] ?? 0), 2);
            $x['units'] = (int)($rev[$c['slug']]['units'] ?? 0);
            return $x;
        }, $rows)]);

    case 'collection_save':
        $id = (int)input('id', 0);
        $name = str_in('name', 80);
        if ($name === '') fail('Give the collection a name.', 422, null, ['field' => 'name']);
        $accent = preg_match('/^#[0-9a-f]{6}$/i', (string)input('accent')) ? input('accent') : '#8B6CFF';
        $vals = [$name, str_in('tagline', 160), str_in('description', 2000), $accent,
                 in_array(input('status'), ['active', 'hidden'], true) ? input('status') : 'active', (int)input('sort', 0)];
        if ($id) {
            q('UPDATE collections SET name = ?, tagline = ?, description = ?, accent = ?, status = ?, sort = ? WHERE id = ?', [...$vals, $id]);
        } else {
            $slug = slugify($name);
            if (q('SELECT 1 FROM collections WHERE slug = ?', [$slug])->fetchColumn()) fail('A collection with this name already exists.', 409);
            q('INSERT INTO collections (name, tagline, description, accent, status, sort, slug, released_at) VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE())', [...$vals, $slug]);
        }
        log_admin($id ? 'Update collection' : 'Add collection', $name);
        ok();

    /* ─────────────────────────── orders ─────────────────────────── */
    case 'orders':
        $where = ['1=1'];
        $args = [];
        $status = (string)input('status', '');
        if (in_array($status, ORDER_STATUSES, true)) { $where[] = 'o.status = ?'; $args[] = $status; }
        if ($term = str_in('q', 80)) {
            $num = (int)preg_replace('/\D/', '', $term);
            $where[] = '(u.name LIKE ? OR u.email LIKE ? OR o.ship_city LIKE ?' . ($num ? ' OR o.id = ?' : '') . ')';
            array_push($args, "%$term%", "%$term%", "%$term%");
            if ($num) $args[] = $num;
        }
        if ($range = (string)input('range', '')) {
            [$s, $e] = range_bounds($range);
            $where[] = 'o.order_date >= ? AND o.order_date < ?';
            array_push($args, $s, $e);
        }
        $w = implode(' AND ', $where);
        $total = (int)q("SELECT COUNT(*) FROM orders o LEFT JOIN users u ON u.id = o.user_id WHERE $w", $args)->fetchColumn();
        $size = 25;
        $page = max(1, (int)input('page', 1));
        $off = ($page - 1) * $size;
        $rows = q("SELECT o.*, u.name customer_name, u.email customer_email,
                (SELECT COALESCE(SUM(quantity),0) FROM order_items WHERE order_id = o.id) pieces
            FROM orders o LEFT JOIN users u ON u.id = o.user_id WHERE $w ORDER BY o.order_date DESC, o.id DESC LIMIT $size OFFSET $off", $args)->fetchAll();
        ok([
            'orders' => array_map(fn($o) => shape_order($o) + ['pieces' => (int)$o['pieces']], $rows),
            'total' => $total, 'page' => $page, 'pageSize' => $size,
            'statusCounts' => status_counts(),
        ]);

    case 'order':
        $o = load_order((int)input('id'));
        if (!$o) fail('Order not found.', 404);
        $cid = $o['customer']['id'] ?? null;
        $o['customerStats'] = $cid ? q("SELECT COUNT(*) orders, COALESCE(SUM(total_price),0) spent FROM orders WHERE user_id = ? AND status <> 'Cancelled'", [$cid])->fetch() : null;
        ok(['order' => $o]);

    case 'order_status':
        $o = change_order_status((int)input('id'), (string)input('status'));
        log_admin('Update order status', order_number((int)$o['id']) . " → {$o['status']}");
        ok(['order' => load_order((int)$o['id'])]);

    case 'orders_bulk_status':
        $ids = array_slice(array_map('intval', (array)input('ids', [])), 0, 100);
        $status = (string)input('status');
        foreach ($ids as $id) change_order_status($id, $status);
        log_admin('Update order status', count($ids) . " orders → $status");
        ok(['updated' => count($ids)]);

    /* ───────────────────────── customers ────────────────────────── */
    case 'customers':
        $where = ["u.role = 'user'"];
        $args = [];
        if ($term = str_in('q', 80)) { $where[] = '(u.name LIKE ? OR u.email LIKE ? OR u.city LIKE ?)'; array_push($args, "%$term%", "%$term%", "%$term%"); }
        if (in_array(input('status'), ['active', 'blocked'], true)) { $where[] = 'u.status = ?'; $args[] = input('status'); }
        $having = match ((string)input('segment', '')) {
            'vip' => 'HAVING spent >= 500',
            'repeat' => 'HAVING orders >= 2',
            'new' => 'HAVING u.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)',
            'none' => 'HAVING orders = 0',
            default => '',
        };
        $sort = match ((string)input('sort', '')) {
            'spent' => 'spent DESC', 'orders' => 'orders DESC, spent DESC', 'name' => 'u.name ASC', 'recent' => 'last_order IS NULL, last_order DESC',
            default => 'u.created_at DESC',
        };
        $w = implode(' AND ', $where);
        $base = "SELECT u.id, u.name, u.email, u.city, u.country, u.status, u.created_at, u.is_demo,
                COUNT(o.id) orders, COALESCE(SUM(o.total_price), 0) spent, MAX(o.order_date) last_order
            FROM users u LEFT JOIN orders o ON o.user_id = u.id AND o.status <> 'Cancelled'
            WHERE $w GROUP BY u.id $having";
        $total = (int)q("SELECT COUNT(*) FROM ($base) t", $args)->fetchColumn();
        $size = 25;
        $page = max(1, (int)input('page', 1));
        $off = ($page - 1) * $size;
        $rows = q("$base ORDER BY $sort LIMIT $size OFFSET $off", $args)->fetchAll();
        $summary = q("SELECT COUNT(*) total, SUM(status = 'blocked') blocked, SUM(created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)) new30 FROM users WHERE role = 'user'")->fetch();
        $buyers = q("SELECT COUNT(DISTINCT user_id) buyers, COUNT(*) orders FROM orders WHERE status <> 'Cancelled' AND user_id IS NOT NULL")->fetch();
        $repeat = (int)q("SELECT COUNT(*) FROM (SELECT user_id FROM orders WHERE status <> 'Cancelled' AND user_id IS NOT NULL GROUP BY user_id HAVING COUNT(*) >= 2) r")->fetchColumn();
        ok([
            'customers' => array_map('shape_customer', $rows),
            'total' => $total, 'page' => $page, 'pageSize' => $size,
            'summary' => [
                'total' => (int)$summary['total'], 'blocked' => (int)$summary['blocked'], 'new30' => (int)$summary['new30'],
                'buyers' => (int)$buyers['buyers'], 'repeatRate' => $buyers['buyers'] ? round($repeat / $buyers['buyers'] * 100, 1) : 0,
                'avgOrders' => $buyers['buyers'] ? round($buyers['orders'] / $buyers['buyers'], 2) : 0,
            ],
        ]);

    case 'customer':
        $id = (int)input('id');
        $u = q("SELECT u.*, COUNT(o.id) orders, COALESCE(SUM(o.total_price),0) spent, MAX(o.order_date) last_order, MIN(o.order_date) first_order
            FROM users u LEFT JOIN orders o ON o.user_id = u.id AND o.status <> 'Cancelled' WHERE u.id = ? GROUP BY u.id", [$id])->fetch();
        if (!$u) fail('Customer not found.', 404);
        $orders = q('SELECT o.*, (SELECT COALESCE(SUM(quantity),0) FROM order_items WHERE order_id = o.id) pieces FROM orders o WHERE o.user_id = ? ORDER BY o.order_date DESC', [$id])->fetchAll();
        $favs = q("SELECT p.name, p.slug, SUM(oi.quantity) units FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id
            WHERE o.user_id = ? AND o.status <> 'Cancelled' GROUP BY p.id ORDER BY units DESC LIMIT 4", [$id])->fetchAll();
        $c = shape_customer($u);
        $c['firstOrder'] = $u['first_order'];
        $c['lastLogin'] = $u['last_login_at'];
        $c['orderList'] = array_map(fn($o) => shape_order($o) + ['pieces' => (int)$o['pieces']], $orders);
        $c['favourites'] = $favs;
        $c['reviews'] = q('SELECT r.rating, r.title, r.created_at, p.name product FROM reviews r JOIN products p ON p.id = r.product_id WHERE r.user_id = ? ORDER BY r.created_at DESC LIMIT 5', [$id])->fetchAll();
        ok(['customer' => $c]);

    case 'customer_status':
        $id = (int)input('id');
        if ($id === (int)$me['id']) fail('You can’t block your own account.', 422);
        $status = input('status') === 'blocked' ? 'blocked' : 'active';
        q("UPDATE users SET status = ? WHERE id = ? AND role = 'user'", [$status, $id]);
        log_admin($status === 'blocked' ? 'Block customer' : 'Unblock customer', customer_label($id));
        ok(['status' => $status]);

    case 'customer_message':
        $id = (int)input('id');
        $title = str_in('title', 180);
        $msg = str_in('message', 2000);
        if ($title === '' || $msg === '') fail('Add a title and a message.', 422);
        notify($id, $title, $msg);
        log_admin('Message customer', customer_label($id) . ": $title");
        ok();

    case 'customer_delete':
        $id = (int)input('id');
        if ($id === (int)$me['id']) fail('You can’t delete your own account.', 422);
        $n = (int)q('SELECT COUNT(*) FROM orders WHERE user_id = ?', [$id])->fetchColumn();
        if ($n) fail("This customer has $n orders; deleting them would erase those orders from your records. Block the account instead.", 409);
        $label = customer_label($id);
        q("DELETE FROM users WHERE id = ? AND role = 'user'", [$id]);
        log_admin('Delete customer', $label);
        ok();

    /* ───────────────────────── inventory ────────────────────────── */
    case 'inventory':
        $threshold = (int)settings()['low_stock_threshold'];
        $vel = q("SELECT oi.product_id, SUM(oi.quantity) units FROM order_items oi JOIN orders o ON o.id = oi.order_id
            WHERE o.status <> 'Cancelled' AND o.order_date >= DATE_SUB(NOW(), INTERVAL 30 DAY) GROUP BY oi.product_id")->fetchAll(PDO::FETCH_KEY_PAIR);
        $rows = q("SELECT * FROM products WHERE status <> 'archived' ORDER BY stock ASC, name")->fetchAll();
        $items = array_map(function ($r) use ($vel, $threshold) {
            $units30 = (int)($vel[$r['id']] ?? 0);
            $perDay = $units30 / 30;
            $stock = (int)$r['stock'];
            $m = meta_of($r);
            return [
                'id' => (int)$r['id'], 'slug' => $r['slug'], 'name' => $r['name'], 'sku' => $r['sku'], 'category' => $r['category'],
                'collection' => $r['collection'], 'status' => $r['status'], 'stock' => $stock, 'stockStatus' => stock_status($stock),
                'sold30' => $units30, 'perDay' => round($perDay, 2),
                'daysOfCover' => $perDay > 0 ? (int)floor($stock / $perDay) : null,
                // enough for 45 days of current sales, never below the low-stock line
                'suggestedReorder' => $perDay > 0 && $stock / $perDay < 21 ? max($threshold * 2, (int)ceil($perDay * 45) - $stock) : 0,
                'value' => round($stock * (float)$r['price'], 2),
                'image' => ($i = $m['images'][0] ?? $r['image']) ? image_entry($i, $r['name']) : null,
            ];
        }, $rows);
        $log = q('SELECT l.delta, l.stock_after, l.reason, l.note, l.created_at, p.name FROM inventory_log l JOIN products p ON p.id = l.product_id
            WHERE l.reason <> \'sale\' ORDER BY l.id DESC LIMIT 14')->fetchAll();
        ok([
            'items' => $items,
            'summary' => [
                'units' => array_sum(array_column($items, 'stock')),
                'value' => round(array_sum(array_column($items, 'value')), 2),
                'low' => count(array_filter($items, fn($i) => $i['stockStatus'] === 'low')),
                'out' => count(array_filter($items, fn($i) => $i['stockStatus'] === 'out')),
                'threshold' => $threshold,
            ],
            'log' => $log,
        ]);

    case 'stock_adjust':
        $id = (int)input('id');
        $reason = in_array(input('reason'), ['restock', 'correction', 'damaged', 'return'], true) ? input('reason') : 'correction';
        $p = q('SELECT name, stock FROM products WHERE id = ?', [$id])->fetch();
        if (!$p) fail('Product not found.', 404);
        $delta = input('set') !== null && input('set') !== '' ? max(0, (int)input('set')) - (int)$p['stock'] : (int)input('delta', 0);
        if ($delta === 0) fail('Nothing to change.', 422);
        stock_move($id, $delta, $reason, str_in('note', 255) ?: null);
        log_admin('Adjust stock', "{$p['name']}: " . ($delta > 0 ? '+' : '') . $delta . " ($reason)");
        ok(['stock' => (int)q('SELECT stock FROM products WHERE id = ?', [$id])->fetchColumn()]);

    /* ───────────────────────── promotions ───────────────────────── */
    case 'promotions':
        $rows = q("SELECT p.*, COUNT(o.id) uses, COALESCE(SUM(o.discount),0) discount_total, COALESCE(SUM(o.total_price),0) revenue
            FROM promotions p LEFT JOIN orders o ON o.promo_code = p.code AND o.status <> 'Cancelled'
            GROUP BY p.id ORDER BY p.active DESC, p.created_at DESC")->fetchAll();
        ok(['promotions' => array_map(function ($p) {
            $now = time();
            $state = !$p['active'] ? 'paused' : (($p['ends_at'] && strtotime($p['ends_at']) < $now) ? 'expired' : (($p['starts_at'] && strtotime($p['starts_at']) > $now) ? 'scheduled' : 'live'));
            if ($p['usage_limit'] !== null && (int)$p['uses'] >= (int)$p['usage_limit']) $state = 'used up';
            return ['id' => (int)$p['id'], 'code' => $p['code'], 'description' => $p['description'], 'type' => $p['type'], 'value' => (float)$p['value'],
                'minSubtotal' => (float)$p['min_subtotal'], 'startsAt' => $p['starts_at'], 'endsAt' => $p['ends_at'],
                'usageLimit' => $p['usage_limit'] !== null ? (int)$p['usage_limit'] : null, 'newCustomersOnly' => (bool)$p['new_customers_only'],
                'active' => (bool)$p['active'], 'state' => $state, 'uses' => (int)$p['uses'],
                'discountTotal' => round((float)$p['discount_total'], 2), 'revenue' => round((float)$p['revenue'], 2)];
        }, $rows)]);

    case 'promo_save':
        $id = (int)input('id', 0);
        $code = strtoupper(preg_replace('/[^A-Z0-9-]/i', '', str_in('code', 40)));
        if (strlen($code) < 3) fail('Codes need at least 3 letters or numbers.', 422, null, ['field' => 'code']);
        $type = input('type') === 'fixed' ? 'fixed' : 'percent';
        $value = (float)input('value', 0);
        if ($value <= 0 || ($type === 'percent' && $value > 90)) fail($type === 'percent' ? 'Use a percentage between 1 and 90.' : 'Set an amount above zero.', 422, null, ['field' => 'value']);
        if (q('SELECT 1 FROM promotions WHERE code = ? AND id <> ?', [$code, $id])->fetchColumn()) fail('That code already exists.', 409, null, ['field' => 'code']);
        $dt = fn($k) => ($v = (string)input($k, '')) && strtotime($v) ? date('Y-m-d H:i:s', strtotime($v)) : null;
        $limit = input('usageLimit');
        $vals = [$code, str_in('description', 255) ?: null, $type, $value, max(0, (float)input('minSubtotal', 0)), $dt('startsAt'), $dt('endsAt'),
                 ($limit === null || $limit === '') ? null : max(1, (int)$limit), input('newCustomersOnly') ? 1 : 0, input('active', true) ? 1 : 0];
        if ($id) q('UPDATE promotions SET code=?, description=?, type=?, value=?, min_subtotal=?, starts_at=?, ends_at=?, usage_limit=?, new_customers_only=?, active=? WHERE id = ?', [...$vals, $id]);
        else q('INSERT INTO promotions (code, description, type, value, min_subtotal, starts_at, ends_at, usage_limit, new_customers_only, active) VALUES (?,?,?,?,?,?,?,?,?,?)', $vals);
        log_admin($id ? 'Update promotion' : 'Add promotion', $code);
        ok();

    case 'promo_toggle':
        q('UPDATE promotions SET active = 1 - active WHERE id = ?', [(int)input('id')]);
        $pr = q('SELECT code, active FROM promotions WHERE id = ?', [(int)input('id')])->fetch();
        if ($pr) log_admin($pr['active'] ? 'Resume promotion' : 'Pause promotion', $pr['code']);
        ok();

    case 'promo_delete':
        $p = q('SELECT code FROM promotions WHERE id = ?', [(int)input('id')])->fetch();
        if (!$p) fail('Promotion not found.', 404);
        if (q('SELECT 1 FROM orders WHERE promo_code = ? LIMIT 1', [$p['code']])->fetchColumn()) {
            q('UPDATE promotions SET active = 0 WHERE id = ?', [(int)input('id')]);
            ok(['message' => "{$p['code']} has been used on orders, so it was paused instead of deleted."]);
        }
        q('DELETE FROM promotions WHERE id = ?', [(int)input('id')]);
        log_admin('Delete promotion', $p['code']);
        ok(['message' => "{$p['code']} was deleted."]);

    /* ────────────────────────── settings ────────────────────────── */
    case 'settings':
        require_once __DIR__ . '/lib/mailer.php';
        ok([
            'settings' => settings(),
            'team' => q("SELECT id, name, email, created_at, last_login_at FROM users WHERE role = 'admin' ORDER BY name")->fetchAll(),
            'demo' => demo_counts(),
            'mailEnabled' => mail_enabled(),
            'me' => public_user($me),
        ]);

    case 'settings_save':
        $allowed = ['shipping_fee' => 'float', 'free_shipping_threshold' => 'float', 'low_stock_threshold' => 'int', 'store_email' => 'email'];
        foreach ($allowed as $k => $type) {
            $v = input($k);
            if ($v === null) continue;
            $v = match ($type) { 'float' => (string)max(0, (float)$v), 'int' => (string)max(0, (int)$v), 'email' => filter_var($v, FILTER_VALIDATE_EMAIL) ?: null };
            if ($v === null) fail('That email address doesn’t look right.', 422, null, ['field' => $k]);
            q('REPLACE INTO settings (`key`, `value`) VALUES (?, ?)', [$k, $v]);
        }
        log_admin('Update settings');
        ok();

    case 'team_role':
        // one manager by design: set by STORE_MANAGER_EMAIL in .env, not from the dashboard
        fail('Aura Store has a single manager, set by STORE_MANAGER_EMAIL in .env. Every other account is a buyer.', 403);

    case 'broadcast':
        $title = str_in('title', 180);
        $msg = str_in('message', 2000);
        if ($title === '' || $msg === '') fail('Add a title and a message.', 422);
        notify(null, $title, $msg);
        log_admin('Send message to everyone', $title);
        ok();

    case 'demo_load':
        require_once __DIR__ . '/lib/demo.php';
        set_time_limit(300);
        $res = demo_load();
        log_admin('Load demo data', "{$res['orders']} orders, {$res['customers']} customers");
        ok(['result' => $res, 'demo' => demo_counts()]);

    case 'demo_remove':
        require_once __DIR__ . '/lib/demo.php';
        $res = demo_remove();
        log_admin('Remove demo data');
        ok(['result' => $res, 'demo' => demo_counts()]);

    case 'export':
        log_admin('Export data', 'JSON');
        ok(['export' => [
            'exportedAt' => date('c'),
            'products' => q('SELECT id, slug, sku, name, category, collection, price, compare_at_price, stock, status, released_at FROM products ORDER BY id')->fetchAll(),
            'orders' => q('SELECT id, user_id, order_date, status, payment_status, subtotal, discount, shipping_fee, total_price, promo_code, ship_city, ship_country FROM orders ORDER BY id')->fetchAll(),
            'customers' => q("SELECT id, name, email, city, country, status, created_at FROM users WHERE role = 'user' ORDER BY id")->fetchAll(),
        ]]);

    case 'activity':
        ok(['activity' => q('SELECT a.id, a.action, a.details, a.created_at, u.name FROM activity_logs a LEFT JOIN users u ON u.id = a.admin_id ORDER BY a.id DESC LIMIT 60')->fetchAll()]);

    case 'search':
        $t = str_in('q', 60);
        if (mb_strlen($t) < 2) ok(['products' => [], 'orders' => [], 'customers' => []]);
        $like = "%$t%";
        $num = (int)preg_replace('/\D/', '', $t);
        ok([
            'products' => q('SELECT id, name, sku, stock FROM products WHERE name LIKE ? OR sku LIKE ? ORDER BY name LIMIT 5', [$like, $like])->fetchAll(),
            'orders' => $num ? q('SELECT o.id, o.status, o.total_price, u.name FROM orders o LEFT JOIN users u ON u.id = o.user_id WHERE o.id = ? OR o.id LIKE ? ORDER BY o.id DESC LIMIT 5', [$num, "$num%"])->fetchAll() : [],
            'customers' => q("SELECT id, name, email FROM users WHERE role = 'user' AND (name LIKE ? OR email LIKE ?) ORDER BY name LIMIT 5", [$like, $like])->fetchAll(),
        ]);

    default:
        fail('Unknown action.', 404);
}

function shape_customer(array $u): array
{
    $spent = (float)$u['spent'];
    $orders = (int)$u['orders'];
    return [
        'id' => (int)$u['id'], 'name' => $u['name'], 'email' => $u['email'], 'city' => $u['city'], 'country' => $u['country'],
        'status' => $u['status'], 'joined' => $u['created_at'], 'orders' => $orders, 'spent' => round($spent, 2),
        'lastOrder' => $u['last_order'], 'isDemo' => (bool)$u['is_demo'],
        'segment' => $spent >= 500 ? 'VIP' : ($orders >= 2 ? 'Repeat' : ($orders === 1 ? 'First order' : 'No orders yet')),
    ];
}

function demo_counts(): array
{
    $c = q('SELECT (SELECT COUNT(*) FROM users WHERE is_demo = 1) customers, (SELECT COUNT(*) FROM orders WHERE is_demo = 1) orders,
        (SELECT COUNT(*) FROM products WHERE is_demo = 1) products, (SELECT COUNT(*) FROM reviews WHERE is_demo = 1) reviews')->fetch();
    $c = array_map('intval', $c);
    return $c + ['active' => $c['orders'] > 0 || $c['products'] > 0, 'loadedAt' => settings()['demo_loaded_at'] ?? null];
}
