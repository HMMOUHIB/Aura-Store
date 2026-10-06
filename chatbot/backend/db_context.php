<?php
/**
 * AURA AI — Admin DB Context API
 * Returns real-time database snapshot for the admin chatbot.
 * Only accessible to logged-in admins (session check).
 */

header('Content-Type: application/json');

if (session_status() === PHP_SESSION_NONE) session_start();

// ── Auth check ────────────────────────────────────────────────
// Only a signed-in admin's browser (the chat widget, same origin) may read the snapshot.
// No CORS header and no "local request" bypass: any page open in the same browser could otherwise read it.
$isAdmin = isset($_SESSION['user_role']) && $_SESSION['user_role'] === 'admin';

if (!$isAdmin) {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized']);
    exit();
}

include(__DIR__ . '/../../config/database.php');

// ── Helper: safe query ────────────────────────────────────────
function safeQuery(PDO $conn, string $sql, array $params = []): array {
    try {
        $stmt = $conn->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll(PDO::FETCH_ASSOC) ?: [];
    } catch (Throwable $e) {
        return [];
    }
}

function safeScalar(PDO $conn, string $sql, array $params = [], $default = 0) {
    try {
        $stmt = $conn->prepare($sql);
        $stmt->execute($params);
        $val = $stmt->fetchColumn();
        return $val !== false ? $val : $default;
    } catch (Throwable $e) {
        return $default;
    }
}

// ══════════════════════════════════════════════════════════════
// 1. USERS
// ══════════════════════════════════════════════════════════════
$totalUsers  = safeScalar($conn, "SELECT COUNT(*) FROM users");
$totalAdmins = safeScalar($conn, "SELECT COUNT(*) FROM users WHERE role='admin'");
$totalClients= safeScalar($conn, "SELECT COUNT(*) FROM users WHERE role='user'");
$newUsersToday = safeScalar($conn,
    "SELECT COUNT(*) FROM users WHERE DATE(created_at) = CURDATE()");
$newUsersWeek = safeScalar($conn,
    "SELECT COUNT(*) FROM users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)");

$recentUsers = safeQuery($conn,
    "SELECT name, email, role, created_at FROM users ORDER BY id DESC LIMIT 5");

// ══════════════════════════════════════════════════════════════
// 2. PRODUCTS
// ══════════════════════════════════════════════════════════════
$totalProducts = safeScalar($conn, "SELECT COUNT(*) FROM products");
$lowStockCount = safeScalar($conn, "SELECT COUNT(*) FROM products WHERE stock <= 5");
$outOfStock    = safeScalar($conn, "SELECT COUNT(*) FROM products WHERE stock = 0");

$lowStockProducts = safeQuery($conn,
    "SELECT name, stock, price, category FROM products WHERE stock <= 5 ORDER BY stock ASC LIMIT 8");

$topProducts = safeQuery($conn,
    "SELECT name, stock, price, category FROM products ORDER BY price DESC LIMIT 5");

$productsByCategory = safeQuery($conn,
    "SELECT category, COUNT(*) as count, AVG(price) as avg_price
     FROM products GROUP BY category ORDER BY count DESC");

$totalInventoryValue = safeScalar($conn,
    "SELECT SUM(price * stock) FROM products", [], 0);

// ══════════════════════════════════════════════════════════════
// 3. ORDERS
// ══════════════════════════════════════════════════════════════
$totalOrders = safeScalar($conn, "SELECT COUNT(*) FROM orders", [], 0);

// Load order status overrides from JSON file
$orderStatusFile = __DIR__ . '/../../../admindashboard/storage/order_status.json';
$orderStatusMap  = [];
if (file_exists($orderStatusFile)) {
    $decoded = json_decode(file_get_contents($orderStatusFile), true);
    if (is_array($decoded)) $orderStatusMap = $decoded;
}

$recentOrders = safeQuery($conn,
    "SELECT o.id, u.name as customer, o.total_price, o.status, o.created_at
     FROM orders o
     LEFT JOIN users u ON o.user_id = u.id
     ORDER BY o.id DESC LIMIT 8");

// Apply JSON status overrides
foreach ($recentOrders as &$order) {
    $id = (string)$order['id'];
    if (isset($orderStatusMap[$id])) {
        $order['status'] = $orderStatusMap[$id];
    }
}
unset($order);

// Count by status
$statusCounts = ['Pending'=>0,'Processing'=>0,'Shipped'=>0,'Delivered'=>0,'Cancelled'=>0];
foreach ($recentOrders as $o) {
    $s = $o['status'] ?? 'Pending';
    if (isset($statusCounts[$s])) $statusCounts[$s]++;
}

$totalRevenue = safeScalar($conn, "SELECT SUM(total_price) FROM orders", [], 0);
$revenueToday = safeScalar($conn,
    "SELECT SUM(total_price) FROM orders WHERE DATE(created_at) = CURDATE()", [], 0);
$revenueWeek  = safeScalar($conn,
    "SELECT SUM(total_price) FROM orders WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)", [], 0);
$revenueMonth = safeScalar($conn,
    "SELECT SUM(total_price) FROM orders WHERE MONTH(created_at) = MONTH(NOW()) AND YEAR(created_at) = YEAR(NOW())", [], 0);

// ══════════════════════════════════════════════════════════════
// 4. NOTIFICATIONS
// ══════════════════════════════════════════════════════════════
$totalNotifications = safeScalar($conn, "SELECT COUNT(*) FROM notifications", [], 0);
$unreadNotifications = safeScalar($conn,
    "SELECT COUNT(*) FROM notifications WHERE is_read = 0", [], 0);

$recentNotifications = safeQuery($conn,
    "SELECT title, message, created_at FROM notifications ORDER BY id DESC LIMIT 5");

// ══════════════════════════════════════════════════════════════
// 5. ACTIVITY LOGS
// ══════════════════════════════════════════════════════════════
$recentActivity = safeQuery($conn,
    "SELECT action, details, created_at FROM activity_logs ORDER BY id DESC LIMIT 8");

// ══════════════════════════════════════════════════════════════
// BUILD CONTEXT
// ══════════════════════════════════════════════════════════════
$context = [
    'generated_at' => date('Y-m-d H:i:s'),
    'store_name'   => 'Aura Store',

    'users' => [
        'total'      => (int)$totalUsers,
        'admins'     => (int)$totalAdmins,
        'clients'    => (int)$totalClients,
        'new_today'  => (int)$newUsersToday,
        'new_this_week' => (int)$newUsersWeek,
        'recent'     => $recentUsers,
    ],

    'products' => [
        'total'           => (int)$totalProducts,
        'low_stock_count' => (int)$lowStockCount,
        'out_of_stock'    => (int)$outOfStock,
        'inventory_value' => round((float)$totalInventoryValue, 2),
        'low_stock_items' => $lowStockProducts,
        'top_by_price'    => $topProducts,
        'by_category'     => $productsByCategory,
    ],

    'orders' => [
        'total'         => (int)$totalOrders,
        'revenue_total' => round((float)$totalRevenue, 2),
        'revenue_today' => round((float)$revenueToday, 2),
        'revenue_week'  => round((float)$revenueWeek, 2),
        'revenue_month' => round((float)$revenueMonth, 2),
        'by_status'     => $statusCounts,
        'recent'        => $recentOrders,
    ],

    'notifications' => [
        'total'   => (int)$totalNotifications,
        'unread'  => (int)$unreadNotifications,
        'recent'  => $recentNotifications,
    ],

    'activity' => [
        'recent_logs' => $recentActivity,
    ],
];

echo json_encode($context, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
