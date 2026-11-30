<?php
/**
 * api.php — Check if app exists in Apple ID purchase history
 *
 * Request:  GET api.php?id=568903335
 * Response: { "success": true, "data": { ...metadata... } }
 *           { "success": false, "error": "Not found" }
 */

error_reporting(E_ALL);
ini_set('display_errors', 0);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

function jsonResponse($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// === Recursive plist XML parser ===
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

function parsePlistContent($content) {
    libxml_use_internal_errors(true);
    $xml = simplexml_load_string($content);
    if ($xml !== false && $xml->getName() === 'plist' && $xml->dict) {
        return parsePlistNode($xml->dict);
    }
    if ($xml !== false && $xml->getName() === 'dict') {
        return parsePlistNode($xml);
    }
    return null;
}

// === Get app ID ===
$id = $_GET['id'] ?? '';
if (!$id) {
    jsonResponse(['success' => false, 'error' => 'Missing app ID'], 400);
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
    jsonResponse(['success' => false, 'error' => 'Apple API error: ' . $curlError], 502);
}

if ($httpCode !== 200) {
    jsonResponse(['success' => false, 'error' => 'Apple API HTTP ' . $httpCode], 502);
}

// === Parse Apple response ===
$appleData = parsePlistContent($response);
if (!$appleData) {
    jsonResponse(['success' => false, 'error' => 'Failed to parse Apple response'], 502);
}

// Check if app exists in purchase history
$status = $appleData['status'] ?? -1;
$song = $appleData['songList'][0] ?? null;

if (!$song) {
    // App not found in purchase history
    jsonResponse([
        'success' => false,
        'error' => 'App not found in purchase history',
        'status' => $status,
    ], 404);
}

// === Extract metadata from song ===
$metadata = $song['metadata'] ?? [];
$assetInfo = $song['asset-info'] ?? [];

// Format file size
$fileSize = $assetInfo['file-size'] ?? 0;
$fileSizeFormatted = '';
if ($fileSize > 0) {
    $mb = $fileSize / (1024 * 1024);
    $fileSizeFormatted = $mb > 1024
        ? round($mb / 1024, 1) . ' GB'
        : round($mb, 1) . ' MB';
}

// Format release date
$releaseDate = $metadata['releaseDate'] ?? '';
$releaseDateFormatted = '';
if ($releaseDate) {
    $dt = strtotime($releaseDate);
    if ($dt !== false) {
        $releaseDateFormatted = date('d.m.Y', $dt);
    }
}

// Get age rating
$ageRating = '';
if (isset($metadata['appAgeRatings']['US']['label'])) {
    $ageRating = $metadata['appAgeRatings']['US']['label'];
} elseif (isset($metadata['rating']['label'])) {
    $ageRating = $metadata['rating']['label'];
}

// Get artwork URL
$artworkUrl = $song['artworkURL'] ?? '';
$iconUrl = $metadata['softwareIcon57x57URL'] ?? '';
$displayIcon = $iconUrl ?: $artworkUrl;

// Build response data — all fields from the mockup
jsonResponse([
    'success' => true,
    'data' => [
        'title'          => $metadata['bundleDisplayName'] ?? ($metadata['itemName'] ?? ''),
        'icon'           => $displayIcon,
        'version'        => $metadata['bundleShortVersionString'] ?? '',
        'build'          => $metadata['bundleVersion'] ?? '',
        'developer'      => $metadata['artistName'] ?? '',
        'category'       => $metadata['genre'] ?? '',
        'ageRating'      => $ageRating,
        'bundleId'       => $metadata['softwareVersionBundleId'] ?? '',
        'releaseDate'    => $releaseDateFormatted ?: $releaseDate,
        'platform'       => $metadata['software-platform'] ?? '',
        'productType'    => $metadata['product-type'] ?? '',
        'fileExtension'  => $metadata['fileExtension'] ?? '',
        'fileSize'       => $fileSizeFormatted,
        'itemId'         => $metadata['itemId'] ?? $id,
        'copyright'      => $metadata['copyright'] ?? '',
        'checkedAt'      => date('d.m.Y H:i'),
    ],
]);
