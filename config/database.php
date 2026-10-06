<?php

// Same settings as the API: DB_* from .env (a real environment variable wins), XAMPP defaults otherwise.
$dbEnv = [];
foreach (is_readable(__DIR__ . '/../.env') ? file(__DIR__ . '/../.env', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) : [] as $line) {
    if (preg_match('/^\s*(DB_[A-Z]+)\s*=\s*(.*?)\s*$/', $line, $mm)) $dbEnv[$mm[1]] = trim($mm[2], "\"'");
}
$dbSetting = fn(string $k, string $default) => getenv($k) !== false && getenv($k) !== '' ? getenv($k) : ($dbEnv[$k] ?? $default);
$host = $dbSetting('DB_HOST', 'localhost');
$port = $dbSetting('DB_PORT', '3306');
$dbname = $dbSetting('DB_NAME', 'aura_store');
$username = $dbSetting('DB_USER', 'root');
$password = $dbSetting('DB_PASSWORD', '');

try {
    $conn = new PDO(
        "mysql:host=$host;port=$port;dbname=$dbname;charset=utf8mb4", // utf8mb4: emoji and accents are stored intact
        $username,
        $password
    );

    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

} catch (PDOException $e) {

    
    die("Database connection failed: " . $e->getMessage());
}

?>