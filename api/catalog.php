<?php
/* =====================================================================
   GET api/catalog.php                → everything the storefront lists
   GET api/catalog.php?action=product&slug=…  → one product with reviews
   The full catalog is small (tens of products), so the storefront loads
   it once and filters / searches in the browser for instant results.
   ===================================================================== */
require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/catalog.php';

header('Cache-Control: no-store');

switch (action()) {
    case '':
    case 'all':
        $ctx = catalog_context();
        $rows = q("SELECT * FROM products WHERE status = 'active' ORDER BY featured DESC, released_at DESC, id DESC")->fetchAll();
        $products = array_map(fn($r) => shape_product($r, $ctx), $rows);
        $counts = [];
        foreach ($products as $p) if ($p['collection']) $counts[$p['collection']] = ($counts[$p['collection']] ?? 0) + 1;
        $collections = array_map(fn($c) => shape_collection($c, $counts),
            q("SELECT * FROM collections WHERE status = 'active' ORDER BY sort, released_at DESC")->fetchAll());
        ok([
            'categories' => categories(),
            'collections' => $collections,
            'products' => $products,
            'bestsellers' => $ctx['bestsellers'],
        ]);

    case 'product':
        $slug = str_in('slug', 160);
        $row = q("SELECT * FROM products WHERE slug = ? AND status <> 'draft'", [$slug])->fetch();
        if (!$row) fail('We couldn’t find that piece. It may have been renamed or retired.', 404, 'not_found');
        $ctx = catalog_context();
        $product = shape_product($row, $ctx);

        $reviews = q("SELECT r.id, r.rating, r.title, r.body, r.fit, r.created_at, u.name, u.city, u.country
            FROM reviews r JOIN users u ON u.id = r.user_id
            WHERE r.product_id = ? ORDER BY r.created_at DESC LIMIT 12", [$row['id']])->fetchAll();
        $reviews = array_map(fn($r) => [
            'id' => (int)$r['id'],
            'rating' => (int)$r['rating'],
            'title' => $r['title'],
            'body' => $r['body'],
            'fit' => $r['fit'],
            'date' => $r['created_at'],
            'author' => short_name($r['name']),
            'location' => $r['city'] ?: $r['country'],
        ], $reviews);

        $dist = array_fill(1, 5, 0);
        $fit = ['small' => 0, 'true' => 0, 'large' => 0];
        foreach (q('SELECT rating, fit FROM reviews WHERE product_id = ?', [$row['id']])->fetchAll() as $r) {
            $dist[(int)$r['rating']]++;
            if (isset($fit[$r['fit'] ?? ''])) $fit[$r['fit']]++;
        }

        $canReview = false;
        if ($u = current_user()) {
            $canReview = (bool)q("SELECT 1 FROM orders o JOIN order_items oi ON oi.order_id = o.id
                WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'Delivered'
                AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.user_id = o.user_id AND r.product_id = oi.product_id) LIMIT 1",
                [$u['id'], $row['id']])->fetchColumn();
        }

        ok([
            'product' => $product,
            'reviews' => $reviews,
            'ratingDistribution' => $dist,
            'fitFeedback' => $fit,
            'canReview' => $canReview,
        ]);

    default:
        fail('Unknown action.', 404);
}

/** "Léa Martin" → "Léa M." — reviews show a first name and an initial. */
function short_name(string $name): string
{
    $parts = preg_split('/\s+/', trim($name));
    $first = array_shift($parts);
    $last = $parts ? mb_substr(end($parts), 0, 1) . '.' : '';
    return trim("$first $last");
}
