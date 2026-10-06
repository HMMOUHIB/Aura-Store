<?php
/* =====================================================================
   Schema migrations. Additive only: existing rows and columns are kept.
   Runs once per version (settings.schema_version), so normal requests
   pay for a single SELECT.
   ===================================================================== */

const SCHEMA_VERSION = 3;

function schema_migrate(PDO $pdo): void
{
    try {
        $v = (int)$pdo->query("SELECT `value` FROM settings WHERE `key` = 'schema_version'")->fetchColumn();
        if ($v >= SCHEMA_VERSION) return;
    } catch (Throwable $e) { /* no settings table yet: first run */ }

    $lock = (bool)$pdo->query("SELECT GET_LOCK('aura_schema', 10)")->fetchColumn();
    try {
        schema_apply($pdo);
        $pdo->prepare("REPLACE INTO settings (`key`, `value`) VALUES ('schema_version', ?)")->execute([(string)SCHEMA_VERSION]);
    } finally {
        if ($lock) $pdo->query("SELECT RELEASE_LOCK('aura_schema')");
    }
}

function col_exists(PDO $pdo, string $table, string $col): bool
{
    $st = $pdo->prepare('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?');
    $st->execute([$table, $col]);
    return (int)$st->fetchColumn() > 0;
}

function index_exists(PDO $pdo, string $table, string $index): bool
{
    $st = $pdo->prepare('SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?');
    $st->execute([$table, $index]);
    return (int)$st->fetchColumn() > 0;
}

function add_cols(PDO $pdo, string $table, array $cols): void
{
    foreach ($cols as $name => $ddl) {
        if (!col_exists($pdo, $table, $name)) $pdo->exec("ALTER TABLE `$table` ADD COLUMN `$name` $ddl");
    }
}

function add_index(PDO $pdo, string $table, string $name, string $ddl): void
{
    if (!index_exists($pdo, $table, $name)) $pdo->exec("ALTER TABLE `$table` ADD $ddl");
}

function schema_apply(PDO $pdo): void
{
    $pdo->exec("CREATE TABLE IF NOT EXISTS settings (
        `key` VARCHAR(64) PRIMARY KEY,
        `value` TEXT NOT NULL,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    /* ── users ── */
    $pdo->exec("CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('user','admin') DEFAULT 'user',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    add_cols($pdo, 'users', [
        'phone' => "VARCHAR(20) NULL",
        'gender' => "ENUM('male','female','other') NULL",
        'status' => "VARCHAR(20) NOT NULL DEFAULT 'active'",
        'city' => "VARCHAR(80) NULL",
        'country' => "VARCHAR(80) NULL",
        'last_login_at' => "DATETIME NULL",
        'is_demo' => "TINYINT(1) NOT NULL DEFAULT 0",
    ]);
    // the old OTP sign-up wrote role 'client', which the enum stored as ''
    $pdo->exec("UPDATE users SET role = 'user' WHERE role = '' OR role IS NULL");
    // blocking used to live in a JSON file next to the admin pages
    $file = AURA_ROOT . '/admindashboard/storage/user_status.json';
    if (is_readable($file)) {
        $map = json_decode((string)file_get_contents($file), true) ?: [];
        $st = $pdo->prepare("UPDATE users SET status = 'blocked' WHERE id = ?");
        foreach ($map as $id => $state) if ($state === 'banned') $st->execute([(int)$id]);
    }

    /* ── catalog ── */
    $pdo->exec("CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        description TEXT NULL,
        price DECIMAL(10,2) NOT NULL DEFAULT 0,
        image VARCHAR(255) NULL,
        stock INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    add_cols($pdo, 'products', [
        'category' => "VARCHAR(50) NULL",
        'slug' => "VARCHAR(160) NULL",
        'sku' => "VARCHAR(40) NULL",
        'collection' => "VARCHAR(60) NULL",
        'compare_at_price' => "DECIMAL(10,2) NULL",
        'status' => "VARCHAR(20) NOT NULL DEFAULT 'active'",
        'featured' => "TINYINT(1) NOT NULL DEFAULT 0",
        'meta' => "LONGTEXT NULL",
        'released_at' => "DATE NULL",
        'updated_at' => "TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP",
        'is_demo' => "TINYINT(1) NOT NULL DEFAULT 0",
    ]);
    // existing products get a slug so they have a product page
    $rows = $pdo->query("SELECT id, name FROM products WHERE slug IS NULL OR slug = ''")->fetchAll(PDO::FETCH_ASSOC);
    $st = $pdo->prepare('UPDATE products SET slug = ? WHERE id = ?');
    foreach ($rows as $r) $st->execute([slugify($r['name']) . '-' . $r['id'], $r['id']]);
    $pdo->exec("UPDATE products SET released_at = DATE(created_at) WHERE released_at IS NULL");
    add_index($pdo, 'products', 'uq_products_slug', 'UNIQUE INDEX uq_products_slug (slug)');

    $pdo->exec("CREATE TABLE IF NOT EXISTS collections (
        id INT AUTO_INCREMENT PRIMARY KEY,
        slug VARCHAR(60) NOT NULL UNIQUE,
        name VARCHAR(80) NOT NULL,
        number VARCHAR(8) NULL,
        tagline VARCHAR(160) NULL,
        description TEXT NULL,
        accent VARCHAR(9) NULL,
        cover VARCHAR(255) NULL,
        video VARCHAR(255) NULL,
        released_at DATE NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'active',
        sort INT NOT NULL DEFAULT 0,
        is_demo TINYINT(1) NOT NULL DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    /* ── orders ── */
    $pdo->exec("CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        total_price DECIMAL(10,2) NOT NULL DEFAULT 0,
        status VARCHAR(60) NOT NULL DEFAULT 'Pending',
        order_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    add_cols($pdo, 'orders', [
        'subtotal' => "DECIMAL(10,2) NULL",
        'shipping_fee' => "DECIMAL(10,2) NOT NULL DEFAULT 0",
        'discount' => "DECIMAL(10,2) NOT NULL DEFAULT 0",
        'promo_code' => "VARCHAR(40) NULL",
        'payment_method' => "VARCHAR(40) NOT NULL DEFAULT 'Pay on delivery'",
        'payment_status' => "VARCHAR(20) NOT NULL DEFAULT 'Due'",
        'ship_name' => "VARCHAR(120) NULL",
        'ship_line1' => "VARCHAR(180) NULL",
        'ship_city' => "VARCHAR(80) NULL",
        'ship_postal' => "VARCHAR(20) NULL",
        'ship_country' => "VARCHAR(80) NULL",
        'ship_phone' => "VARCHAR(30) NULL",
        'updated_at' => "TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP",
        'is_demo' => "TINYINT(1) NOT NULL DEFAULT 0",
    ]);
    $pdo->exec("UPDATE orders SET subtotal = total_price WHERE subtotal IS NULL");
    $pdo->exec("UPDATE orders SET payment_status = 'Paid' WHERE status = 'Delivered' AND payment_status = 'Due'");
    add_index($pdo, 'orders', 'ix_orders_date', 'INDEX ix_orders_date (order_date)');
    add_index($pdo, 'orders', 'ix_orders_status', 'INDEX ix_orders_status (status)');

    $pdo->exec("CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT NULL,
        product_name VARCHAR(180) NOT NULL DEFAULT '',
        price DECIMAL(10,2) NOT NULL DEFAULT 0,
        quantity INT NOT NULL DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    add_cols($pdo, 'order_items', [
        'product_name' => "VARCHAR(180) NOT NULL DEFAULT ''",
        'quantity' => "INT NOT NULL DEFAULT 1",
        'size' => "VARCHAR(16) NULL",
        'color' => "VARCHAR(40) NULL",
        'sku' => "VARCHAR(40) NULL",
    ]);
    add_index($pdo, 'order_items', 'ix_items_product', 'INDEX ix_items_product (product_id)');

    $pdo->exec("CREATE TABLE IF NOT EXISTS order_events (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        status VARCHAR(30) NOT NULL,
        note VARCHAR(255) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX ix_events_order (order_id),
        CONSTRAINT fk_events_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    // orders placed before this table existed get their first event
    $pdo->exec("INSERT INTO order_events (order_id, status, created_at)
        SELECT o.id, 'Pending', o.order_date FROM orders o
        WHERE NOT EXISTS (SELECT 1 FROM order_events e WHERE e.order_id = o.id)");
    $pdo->exec("INSERT INTO order_events (order_id, status, created_at)
        SELECT o.id, o.status, COALESCE(o.updated_at, o.order_date) FROM orders o
        WHERE o.status <> 'Pending' AND NOT EXISTS (SELECT 1 FROM order_events e WHERE e.order_id = o.id AND e.status = o.status)");

    /* ── people & messages ── */
    $pdo->exec("CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NULL,
        title VARCHAR(180) NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        is_read TINYINT(1) DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    add_cols($pdo, 'notifications', ['is_read' => "TINYINT(1) DEFAULT 0", 'is_demo' => "TINYINT(1) NOT NULL DEFAULT 0"]);
    add_index($pdo, 'notifications', 'ix_notif_user', 'INDEX ix_notif_user (user_id)');
    // a broadcast (user_id NULL) is one row for everyone, so "read" is tracked per person here
    $pdo->exec("CREATE TABLE IF NOT EXISTS notification_reads (
        notification_id INT NOT NULL,
        user_id INT NOT NULL,
        PRIMARY KEY (notification_id, user_id),
        CONSTRAINT fk_nr_notif FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE,
        CONSTRAINT fk_nr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $pdo->exec("CREATE TABLE IF NOT EXISTS activity_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        admin_id INT NOT NULL,
        action VARCHAR(255) NOT NULL,
        details TEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $pdo->exec("CREATE TABLE IF NOT EXISTS reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        user_id INT NOT NULL,
        order_id INT NULL,
        rating TINYINT NOT NULL,
        title VARCHAR(120) NOT NULL,
        body TEXT NOT NULL,
        fit VARCHAR(10) NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        is_demo TINYINT(1) NOT NULL DEFAULT 0,
        UNIQUE KEY uq_review (product_id, user_id),
        INDEX ix_reviews_product (product_id),
        CONSTRAINT fk_reviews_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    $pdo->exec("CREATE TABLE IF NOT EXISTS wishlist_items (
        user_id INT NOT NULL,
        product_id INT NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, product_id),
        CONSTRAINT fk_wish_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_wish_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    /* ── promotions ── */
    $pdo->exec("CREATE TABLE IF NOT EXISTS promotions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        code VARCHAR(40) NOT NULL UNIQUE,
        description VARCHAR(255) NULL,
        type VARCHAR(10) NOT NULL DEFAULT 'percent',
        value DECIMAL(10,2) NOT NULL,
        min_subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
        starts_at DATETIME NULL,
        ends_at DATETIME NULL,
        usage_limit INT NULL,
        new_customers_only TINYINT(1) NOT NULL DEFAULT 0,
        active TINYINT(1) NOT NULL DEFAULT 1,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        is_demo TINYINT(1) NOT NULL DEFAULT 0
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    /* ── inventory & traffic ── */
    $pdo->exec("CREATE TABLE IF NOT EXISTS inventory_log (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        delta INT NOT NULL,
        stock_after INT NOT NULL,
        reason VARCHAR(40) NOT NULL,
        note VARCHAR(255) NULL,
        admin_id INT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        is_demo TINYINT(1) NOT NULL DEFAULT 0,
        INDEX ix_inv_product (product_id),
        CONSTRAINT fk_inv_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

    // one row per day and source; the storefront writes 'live', the demo loader writes 'demo'
    $pdo->exec("CREATE TABLE IF NOT EXISTS traffic_daily (
        day DATE NOT NULL,
        source VARCHAR(8) NOT NULL DEFAULT 'live',
        visitors INT NOT NULL DEFAULT 0,
        product_views INT NOT NULL DEFAULT 0,
        add_to_cart INT NOT NULL DEFAULT 0,
        checkouts INT NOT NULL DEFAULT 0,
        PRIMARY KEY (day, source)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

function slugify(string $s): string
{
    $s = strtolower(trim($s));
    $s = strtr($s, ['é' => 'e', 'è' => 'e', 'ê' => 'e', 'à' => 'a', 'â' => 'a', 'ô' => 'o', 'û' => 'u', 'ç' => 'c', 'ï' => 'i', 'ö' => 'o', 'ü' => 'u', 'ä' => 'a']);
    $s = preg_replace('/[^a-z0-9]+/', '-', $s);
    return trim($s, '-') ?: 'item';
}
