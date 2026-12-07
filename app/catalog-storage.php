<?php
declare(strict_types=1);

const CATALOG_CATEGORIES = ['banks', 'finance', 'transport', 'services', 'business', 'media', 'social', 'ai-vpn', 'games'];

function catalogProducts(array $state, bool $includeHidden = false): array
{
    $base = json_decode((string) file_get_contents(__DIR__ . '/products.json'), true, 32, JSON_THROW_ON_ERROR);
    $products = array_column($base, null, 'id');
    foreach ($state['catalog_edits'] ?? [] as $id => $product) {
        if ($product === null) unset($products[$id]);
        else $products[$id] = $product;
    }
    if ($includeHidden) return $products;
    return array_filter($products, static fn(array $product): bool => $product['visible'] ?? true);
}

function catalogRevision(array $product): string
{
    return hash('sha256', json_encode($product, JSON_THROW_ON_ERROR));
}

function catalogImage(string $value): bool
{
    if (preg_match('~\Amedia/catalog/[0-9]+/[a-z0-9-]+\.webp\z~', $value)) return true;
    $parts = parse_url($value);
    return filter_var($value, FILTER_VALIDATE_URL) !== false && ($parts['scheme'] ?? '') === 'https'
        && !isset($parts['user']) && !isset($parts['pass']);
}

function editedProduct(array $input): array
{
    $fields = ['title' => 180, 'artistName' => 180, 'description' => 9000, 'version' => 80,
        'system' => 80, 'fileSize' => 80, 'img' => 2048, 'category' => 40];
    $product = [];
    foreach ($fields as $field => $limit) {
        $value = $input[$field] ?? '';
        if (!is_string($value) || strlen($value) > $limit) {
            throw new InvalidArgumentException('Проверьте длину полей карточки.');
        }
        $product[$field] = trim($value);
    }
    if ($product['title'] === '' || !in_array($product['category'], CATALOG_CATEGORIES, true)) {
        throw new InvalidArgumentException('Укажите название и категорию.');
    }
    if ($product['img'] !== '' && !catalogImage($product['img'])) {
        throw new InvalidArgumentException('Для иконки нужна HTTPS-ссылка или путь к изображению каталога.');
    }
    $bundleId = $input['bundleId'] ?? '';
    if (!is_string($bundleId)) throw new InvalidArgumentException('Проверьте Bundle ID.');
    $bundleId = trim($bundleId);
    if ($bundleId !== '') {
        if (strlen($bundleId) > 255 || !preg_match('/\A[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+\z/', $bundleId)) {
            throw new InvalidArgumentException('Проверьте Bundle ID. Пример — com.example.app.');
        }
        $product['bundleId'] = $bundleId;
    }
    $screenshots = $input['screenshots'] ?? [];
    if (!is_array($screenshots) || !array_is_list($screenshots) || count($screenshots) > 10) {
        throw new InvalidArgumentException('Укажите до 10 ссылок на скриншоты.');
    }
    foreach ($screenshots as $url) {
        if (!is_string($url) || strlen($url) > 2048 || !catalogImage($url)) {
            throw new InvalidArgumentException('Проверьте ссылки на скриншоты.');
        }
    }
    if (!is_bool($input['visible'] ?? null)) throw new InvalidArgumentException('Укажите видимость карточки.');
    $product['screenshots'] = array_values(array_unique($screenshots));
    $product['visible'] = $input['visible'];
    return $product;
}
