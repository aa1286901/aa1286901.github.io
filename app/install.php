<?php
header('Content-Type: text/plain; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Получаем App Store ID из GET параметра
$id = $_GET['id'] ?? '';
if (!$id) {
    http_response_code(404);
    echo '<?xml version="1.0" encoding="UTF-8"?><error>Missing app ID</error>';
    exit;
}

// Формируем тело запроса (plist XML) напрямую из ID
$appleCookie = getenv('AHMEDOV_APPLE_COOKIE');
$appleDsid = getenv('AHMEDOV_APPLE_DSID');
$appleGuid = getenv('AHMEDOV_APPLE_GUID');

if (!$appleCookie || !$appleDsid || !preg_match('/\A[0-9a-f]+\z/i', $appleGuid ?: '')) {
    http_response_code(503);
    exit('Apple session configuration is missing.');
}

$plistBody = '<?xml version="1.0" encoding="UTF-8"?>'
    . '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">'
    . '<plist version="1.0"><dict>'
    . '<key>creditDisplay</key><string></string>'
    . '<key>guid</key><string>' . $appleGuid . '</string>'
    . '<key>salableAdamId</key><string>' . $id . '</string>'
    . '</dict></plist>';

// Заголовки для запроса к Apple
$headers = [
    'Cookie: ' . $appleCookie,
    'User-Agent: Configurator/2.20 (Macintosh; OS X 26.5.1; 25F80) AppleWebKit/1624.2.5.11.4',
    'Content-Type: application/x-apple-plist',
    'X-Dsid: ' . $appleDsid,
];

// URL Apple API
$url = 'https://buy.itunes.apple.com/WebObjects/MZFinance.woa/wa/volumeStoreDownloadProduct?guid=' . rawurlencode($appleGuid);

// Создаём cURL запрос
$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL => $url,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $plistBody,
    CURLOPT_HTTPHEADER => $headers,
    CURLOPT_ENCODING => 'gzip, deflate',
    CURLOPT_TIMEOUT => 30,
    CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_2_0,
    CURLOPT_CONNECTTIMEOUT => 10,
    CURLOPT_SSL_VERIFYPEER => true,
    CURLOPT_SSL_VERIFYHOST => 2,
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($curlError) {
    http_response_code(500);
    echo '<?xml version="1.0" encoding="UTF-8"?><error>cURL Error: ' . htmlspecialchars($curlError) . '</error>';
    exit;
}

if ($httpCode !== 200) {
    http_response_code($httpCode);
    echo '<?xml version="1.0" encoding="UTF-8"?><error>Apple API returned HTTP ' . intval($httpCode) . '</error>';
    exit;
}

// === Рекурсивный парсер plist XML в ассоциативный массив ===
function parsePlistNode(SimpleXMLElement $el) {
    switch ($el->getName()) {
        case 'dict':
            $result = [];
            $key = null;
            foreach ($el->children() as $child) {
                if ($child->getName() === 'key') {
                    $key = (string)$child;
                } else {
                    if ($key !== null) {
                        $result[$key] = parsePlistNode($child);
                        $key = null;
                    }
                }
            }
            return $result;
        case 'array':
            $result = [];
            foreach ($el->children() as $child) {
                $result[] = parsePlistNode($child);
            }
            return $result;
        case 'string':
            return (string)$el;
        case 'integer':
            return (int)$el;
        case 'real':
            return (float)$el;
        case 'true':
            return true;
        case 'false':
            return false;
        case 'data':
            return (string)$el;
        default:
            return (string)$el;
    }
}

// Экранирование значений для XML
function x($s) {
    return htmlspecialchars((string)$s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
}

// Парсим ответ Apple
libxml_use_internal_errors(true);
$xml = simplexml_load_string($response);

if ($xml === false) {
    http_response_code(502);
    echo '<?xml version="1.0" encoding="UTF-8"?><error>Failed to parse Apple response</error>';
    exit;
}

$data = parsePlistNode($xml->dict);

// Извлекаем данные о приложении из songList[0]
$song = $data['songList'][0] ?? null;
if (!$song) {
    http_response_code(502);
    echo '<?xml version="1.0" encoding="UTF-8"?><error>No songList in Apple response</error>';
    exit;
}

$ipaUrl     = 'https://ahmedov.online/app/'.$id.'/app.ipa';
$artworkUrl = $song['artworkURL'] ?? '';
$metadata   = $song['metadata'] ?? [];
$bundleId   = $metadata['softwareVersionBundleId'] ?? '';
$version    = $metadata['bundleShortVersionString'] ?? '';
$title      = $metadata['bundleDisplayName'] ?? ($metadata['itemName'] ?? '');
$iconUrl    = $metadata['softwareIcon57x57URL'] ?? '';

// display-image — маленькая иконка (114x114), full-size-image — большая (600x600)
$displayIcon = $iconUrl ?: $artworkUrl;
$fullIcon    = $artworkUrl ?: $iconUrl;

if (!$ipaUrl || !$bundleId) {
    http_response_code(502);
    echo '<?xml version="1.0" encoding="UTF-8"?><error>Missing required fields (URL or bundle-identifier) in Apple response</error>';
    exit;
}

// === Генерируем манифест plist для установки IPA ===
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">' . "\n";
echo '<plist version="1.0">' . "\n";
echo '<dict>' . "\n";
echo '<key>items</key>' . "\n";
echo '<array>' . "\n";
echo '<dict>' . "\n";
echo '<key>assets</key>' . "\n";
echo '<array>' . "\n";
echo '<dict><key>kind</key><string>software-package</string><key>url</key><string>' . x($ipaUrl) . '</string></dict>' . "\n";
echo '<dict><key>kind</key><string>display-image</string><key>url</key><string>' . x($displayIcon) . '</string></dict>' . "\n";
echo '<dict><key>kind</key><string>full-size-image</string><key>url</key><string>' . x($fullIcon) . '</string></dict>' . "\n";
echo '</array>' . "\n";
echo '<key>metadata</key>' . "\n";
echo '<dict>' . "\n";
echo '<key>bundle-identifier</key><string>' . x($bundleId) . '</string>' . "\n";
echo '<key>bundle-version</key><string>' . x($version) . '</string>' . "\n";
echo '<key>kind</key><string>software</string>' . "\n";
echo '<key>title</key><string>' . x($title) . '</string>' . "\n";
echo '</dict>' . "\n";
echo '</dict>' . "\n";
echo '</array>' . "\n";
echo '</dict>' . "\n";
echo '</plist>' . "\n";
