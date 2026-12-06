<?php
declare(strict_types=1);

require_once __DIR__ . '/account-storage.php';
require_once __DIR__ . '/catalog-storage.php';

ini_set('display_errors', '0');
umask(0077);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

try {
    $documentRoot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
    if ($documentRoot === false) throw new RuntimeException('Document root unavailable');
    $root = accountRoot($documentRoot);
    $read = static function (array $state): array {
        return array_values(array_map(static function (array $product): array {
            unset($product['visible']);
            return $product;
        }, catalogProducts($state)));
    };
    $products = is_dir($root) ? store($root, $read) : $read([]);
    echo json_encode($products, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
} catch (Throwable $error) {
    error_log('ahmedov catalog: ' . get_class($error));
    http_response_code(503);
    echo '{"error":"Каталог временно недоступен."}';
}
