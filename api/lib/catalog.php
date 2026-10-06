<?php
/* =====================================================================
   Product / collection shaping shared by the storefront and the admin.
   A product row keeps its core fields in columns (name, price, stock …)
   and the merchandising details in products.meta (JSON).
   ===================================================================== */

const IMAGE_WIDTHS = [480, 800, 1200];

/** "media/products/x/front" is a rendered set (front-480.webp …); anything with an extension is a single file. */
function image_entry(string $path, string $alt): array
{
    $path = ltrim(preg_replace('#^(\.\./)+#', '', trim($path)), '/');
    if (preg_match('#\.(webp|jpe?g|png|gif|avif)$#i', $path) || preg_match('#^(https?:)?//#', $path)) {
        return ['src' => $path, 'srcSet' => null, 'alt' => $alt];
    }
    $set = implode(', ', array_map(fn($w) => "$path-$w.webp {$w}w", IMAGE_WIDTHS));
    return ['src' => "$path-800.webp", 'srcSet' => $set, 'alt' => $alt];
}

function video_entry(?string $path): ?array
{
    if (!$path) return null;
    $path = ltrim($path, '/');
    return ['mp4' => "$path.mp4", 'webm' => "$path.webm", 'poster' => "$path-poster.webp", 'mobile' => "$path-m.mp4"];
}

function meta_of(array $row): array
{
    $m = json_decode((string)($row['meta'] ?? ''), true);
    $m = is_array($m) ? $m : [];
    // products from before the rebuild keep their one picture in the `image` column
    if (empty($m['images']) && !empty($row['image'])) $m['images'] = [$row['image']];
    return $m;
}

function stock_status(int $stock): string
{
    if ($stock <= 0) return 'out';
    return $stock <= (int)settings()['low_stock_threshold'] ? 'low' : 'in';
}

/** Units sold per product (cancelled orders excluded) over the last $days days. */
function sales_by_product(int $days = 90): array
{
    $rows = q("SELECT oi.product_id, SUM(oi.quantity) units
        FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE o.status <> 'Cancelled' AND o.order_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
        GROUP BY oi.product_id", [$days])->fetchAll(PDO::FETCH_KEY_PAIR);
    return array_map('intval', $rows);
}

function ratings_by_product(): array
{
    $out = [];
    foreach (q('SELECT product_id, AVG(rating) avg, COUNT(*) n FROM reviews GROUP BY product_id')->fetchAll() as $r) {
        $out[(int)$r['product_id']] = ['rating' => round((float)$r['avg'], 1), 'count' => (int)$r['n']];
    }
    return $out;
}

/** The product as the API returns it. $ctx carries the sales / rating / bestseller lookups for the whole list. */
function shape_product(array $row, array $ctx = []): array
{
    $m = meta_of($row);
    $id = (int)$row['id'];
    $name = $row['name'];
    $images = $m['images'] ?? [];
    if (!$images && !empty($row['image'])) $images = [$row['image']];
    $views = ['front' => 'front view', 'back' => 'back view', 'detail' => 'close-up detail'];
    $imgs = [];
    foreach (array_values($images) as $i => $p) {
        $key = basename((string)$p);
        $imgs[] = image_entry((string)$p, $name . ', ' . ($views[preg_replace('/\..*$/', '', $key)] ?? 'photo ' . ($i + 1)));
    }
    $stock = (int)$row['stock'];
    $released = $row['released_at'] ?? null;
    $rating = $ctx['ratings'][$id] ?? null;
    return [
        'id' => $id,
        'slug' => $row['slug'],
        'sku' => $row['sku'] ?? null,
        'name' => $name,
        'category' => $row['category'] ?? null,
        'collection' => $row['collection'] ?? null,
        'price' => (float)$row['price'],
        'compareAtPrice' => $row['compare_at_price'] !== null ? (float)$row['compare_at_price'] : null,
        'currency' => settings()['currency'],
        'shortDescription' => $m['shortDescription'] ?? mb_strimwidth((string)$row['description'], 0, 110, '…'),
        'description' => (string)($row['description'] ?? ''),
        'colors' => $m['colors'] ?? [],
        'sizes' => $m['sizes'] ?? [],
        'fit' => $m['fit'] ?? null,
        'material' => $m['material'] ?? null,
        'details' => $m['details'] ?? [],
        'care' => $m['care'] ?? [],
        'tags' => $m['tags'] ?? [],
        'badge' => $m['badge'] ?? null,
        'featured' => (bool)$row['featured'],
        'status' => $row['status'] ?? 'active',
        'releasedAt' => $released,
        'isNew' => $released && strtotime($released) >= strtotime('-30 days'),
        'isBestseller' => in_array($id, $ctx['bestsellers'] ?? [], true),
        'stock' => $stock,
        'stockStatus' => stock_status($stock),
        'images' => $imgs,
        // the model cut out on a transparent background, shown on the grey product tiles;
        // fit 'fill' marks a close-up portrait that fills its tile instead of standing in it
        'cutout' => !empty($m['cutout']) ? image_entry($m['cutout'], $row['name']) + ['fit' => ($m['cutoutFit'] ?? '') === 'fill' ? 'fill' : 'figure'] : null,
        // the garment alone (no body, no background), for the drifting row in the home hero
        'garment' => !empty($m['garment']) ? image_entry($m['garment'], $row['name']) : null,
        'video' => video_entry($m['video'] ?? null),
        'rating' => $rating['rating'] ?? null,
        'reviewCount' => $rating['count'] ?? 0,
        'sold90' => $ctx['sales'][$id] ?? 0,
    ];
}

function catalog_context(): array
{
    $sales = sales_by_product(90);
    arsort($sales);
    $best = array_slice(array_keys(array_filter($sales, fn($u) => $u >= 5)), 0, 6);
    return ['sales' => $sales, 'ratings' => ratings_by_product(), 'bestsellers' => array_map('intval', $best)];
}

function shape_collection(array $c, array $counts = []): array
{
    return [
        'slug' => $c['slug'],
        'name' => $c['name'],
        'number' => $c['number'],
        'tagline' => $c['tagline'],
        'description' => $c['description'],
        'accent' => $c['accent'],
        'cover' => $c['cover'] ? image_entry($c['cover'], $c['name'] . ' collection campaign image') : null,
        'video' => video_entry($c['video']),
        'releasedAt' => $c['released_at'],
        'status' => $c['status'],
        'productCount' => $counts[$c['slug']] ?? 0,
    ];
}

function catalog_file(): array
{
    static $c = null;
    if ($c === null) {
        // brand, categories and collections; the pieces themselves live in data/products.json
        $c = json_decode((string)file_get_contents(AURA_ROOT . '/data/catalog.json'), true);
        $c['products'] = json_decode((string)file_get_contents(AURA_ROOT . '/data/products.json'), true)['products'] ?? [];
    }
    return $c;
}

function categories(): array { return catalog_file()['categories']; }
