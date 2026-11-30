<?php
error_reporting(E_ALL);
ini_set('display_errors', 0);

set_time_limit(600);
ini_set('memory_limit', '512M');

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Apple ID account
$APPLE_ID = getenv('AHMEDOV_APPLE_ID');

// ==================== Helper Functions ====================

function errorExit($msg, $code = 500) {
    while (ob_get_level()) ob_end_clean();
    if (!headers_sent()) {
        header('Content-Type: text/plain; charset=utf-8');
        http_response_code($code);
    }
    echo "ERROR: " . $msg . "\n";
    exit;
}

// Рекурсивный парсер plist XML → associative array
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

// Check if array is sequential (list) vs associative (dict)
function isList($arr) {
    if (empty($arr)) return true;
    return array_keys($arr) === range(0, count($arr) - 1);
}

// XML escape helper
function x($s) {
    return htmlspecialchars((string)$s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
}

// Рекурсивный генератор plist XML из PHP array
function buildPlist($data, $indent = 0) {
    $pad = str_repeat("	", $indent);
    $padChild = str_repeat("	", $indent + 1);

    if (is_array($data) && !isList($data)) {
        ksort($data);
        $out = $pad . "<dict>\n";
        foreach ($data as $key => $value) {
            $out .= $padChild . "<key>" . x($key) . "</key>\n";
            $out .= buildPlist($value, $indent + 1) . "\n";
        }
        $out .= $pad . "</dict>";
        return $out;
    } elseif (is_array($data)) {
        $out = $pad . "<array>\n";
        foreach ($data as $item) {
            $out .= buildPlist($item, $indent + 1) . "\n";
        }
        $out .= $pad . "</array>";
        return $out;
    } elseif (is_bool($data)) {
        return $pad . ($data ? "<true/>" : "<false/>");
    } elseif (is_int($data)) {
        return $pad . "<integer>" . $data . "</integer>";
    } elseif (is_float($data)) {
        return $pad . "<real>" . $data . "</real>";
    } else {
        return $pad . "<string>" . x($data) . "</string>";
    }
}

// Parse plist content (XML or binary via plutil)
function parsePlistContent($content) {
    libxml_use_internal_errors(true);
    $xml = simplexml_load_string($content);
    if ($xml !== false && $xml->getName() === 'plist' && $xml->dict) {
        return parsePlistNode($xml->dict);
    }
    if ($xml !== false && $xml->getName() === 'dict') {
        return parsePlistNode($xml);
    }

    // Binary plist — try plutil (macOS)
    $tempFile = tempnam(sys_get_temp_dir(), 'plist_');
    file_put_contents($tempFile, $content);
    $xmlContent = shell_exec("plutil -convert xml1 -o - " . escapeshellarg($tempFile) . " 2>/dev/null");
    unlink($tempFile);

    if ($xmlContent) {
        libxml_use_internal_errors(true);
        $xml = simplexml_load_string($xmlContent);
        if ($xml !== false && $xml->getName() === 'plist' && $xml->dict) {
            return parsePlistNode($xml->dict);
        }
        if ($xml !== false && $xml->getName() === 'dict') {
            return parsePlistNode($xml);
        }
    }

    return null;
}

// ==================== Stage 1: Request to Apple API ====================

$id = $_GET['id'] ?? '455652438';

$appleCookie = getenv('AHMEDOV_APPLE_COOKIE');
$appleDsid = getenv('AHMEDOV_APPLE_DSID');
$appleGuid = getenv('AHMEDOV_APPLE_GUID');

if (!$appleCookie || !$appleDsid || !preg_match('/\A[0-9a-f]+\z/i', $appleGuid ?: '') || !$APPLE_ID) {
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

$url = 'https://buy.itunes.apple.com/WebObjects/MZFinance.woa/wa/volumeStoreDownloadProduct?guid=' . rawurlencode($appleGuid);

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

if ($curlError) errorExit('Apple API cURL error: ' . $curlError);
if ($httpCode !== 200) errorExit('Apple API returned HTTP ' . $httpCode, $httpCode);

// ==================== Stage 2: Parse Response & Extract sinf ====================

$appleData = parsePlistContent($response);
if (!$appleData) errorExit('Failed to parse Apple response');

$song = $appleData['songList'][0] ?? null;
if (!$song) errorExit('No songList in Apple response');

$ipaUrl   = $song['URL'] ?? '';
$metadata = $song['metadata'] ?? [];
$songId   = $song['songId'] ?? '';
$md5      = $song['md5'] ?? '';
$fileSize = $song['asset-info']['file-size'] ?? 0;

if (!$ipaUrl) errorExit('No IPA URL in Apple response');

// Extract sinf data (base64) and decode to binary
$sinfs = $song['sinfs'] ?? [];
$sinfBinary = null;
if (!empty($sinfs)) {
    $sinfBase64 = $sinfs[0]['sinf'] ?? '';
    // Clean whitespace/newlines from base64
    $sinfBase64 = preg_replace('/\s+/', '', $sinfBase64);
    $sinfBinary = base64_decode($sinfBase64, true);
    if ($sinfBinary === false) {
        errorExit('Failed to base64-decode sinf data');
    }
}

// ==================== Stage 3: Download IPA ====================

$tempIpa = tempnam(sys_get_temp_dir(), 'ipa_dl_');
$fp = fopen($tempIpa, 'w+');
if (!$fp) errorExit('Failed to create temp file for IPA download');

$ch = curl_init();
curl_setopt_array($ch, [
    CURLOPT_URL => $ipaUrl,
    CURLOPT_FILE => $fp,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_TIMEOUT => 600,
    CURLOPT_CONNECTTIMEOUT => 30,
    CURLOPT_SSL_VERIFYPEER => false,
    CURLOPT_SSL_VERIFYHOST => 0,
    CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_2_0,
    CURLOPT_USERAGENT => 'Configurator/2.19 (Macintosh; OS X 26.3; 25D125) AppleWebKit/1623.2.7.11.6',
]);

curl_exec($ch);
$curlError = curl_error($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
fclose($fp);

if ($curlError) {
    unlink($tempIpa);
    errorExit('IPA download failed: ' . $curlError);
}
if ($httpCode !== 200) {
    unlink($tempIpa);
    errorExit('IPA download HTTP ' . $httpCode, $httpCode);
}

// ==================== Stage 4: Open ZIP Archive ====================

if (!class_exists('ZipArchive')) {
    unlink($tempIpa);
    errorExit('ZipArchive class not available (PHP zip extension missing)');
}

$zip = new ZipArchive();
if ($zip->open($tempIpa) !== true) {
    unlink($tempIpa);
    errorExit('Failed to open IPA as ZIP archive');
}

// ==================== Stage 5: Inject sinf + iTunesMetadata.plist ====================

// --- Find Payload/*.app ---
$appDir = null;
for ($i = 0; $i < $zip->numFiles; $i++) {
    $entry = $zip->getNameIndex($i);
    if (preg_match('#^Payload/([^/]+)\.app/Info\.plist$#', $entry, $m)) {
        $appDir = $m[1];
        break;
    }
}
if ($appDir === null) {
    $zip->close();
    unlink($tempIpa);
    errorExit('Payload/*.app/Info.plist not found in IPA');
}

$appPath = 'Payload/' . $appDir . '.app/';

// --- Read Info.plist from archive ---
$infoPlistContent = $zip->getFromName($appPath . 'Info.plist');
$infoPlist = null;
if ($infoPlistContent !== false) {
    $infoPlist = parsePlistContent($infoPlistContent);
}

// --- Determine executable name (for sinf filename) ---
$execName = $infoPlist['CFBundleExecutable'] ?? $appDir;

// --- Inject sinf into SC_Info/ ---
if ($sinfBinary !== null) {
    $sinfPath = $appPath . 'SC_Info/' . $execName . '.sinf';
    // Remove existing sinf if present
    $zip->deleteName($sinfPath);
    // Add decoded sinf binary
    if (!$zip->addFromString($sinfPath, $sinfBinary)) {
        $zip->close();
        unlink($tempIpa);
        errorExit('Failed to add sinf to archive at ' . $sinfPath);
    }
}

// --- Build iTunesMetadata.plist ---
$itunesMetadata = $metadata;
$itunesMetadata['apple-id'] = $APPLE_ID;
$itunesMetadata['userName'] = $APPLE_ID;

if ($infoPlist) {
    if (isset($infoPlist['CFBundleDisplayName'])) {
        $itunesMetadata['bundleDisplayName'] = $infoPlist['CFBundleDisplayName'];
    } elseif (isset($infoPlist['CFBundleName'])) {
        $itunesMetadata['bundleDisplayName'] = $infoPlist['CFBundleName'];
    }
    if (isset($infoPlist['CFBundleShortVersionString'])) {
        $itunesMetadata['bundleShortVersionString'] = $infoPlist['CFBundleShortVersionString'];
    }
    if (isset($infoPlist['CFBundleVersion'])) {
        $itunesMetadata['bundleVersion'] = $infoPlist['CFBundleVersion'];
    }
    if (isset($infoPlist['CFBundleIdentifier']) && !isset($itunesMetadata['softwareVersionBundleId'])) {
        $itunesMetadata['softwareVersionBundleId'] = $infoPlist['CFBundleIdentifier'];
    }
}

ksort($itunesMetadata);

$plistXml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
$plistXml .= '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">' . "\n";
$plistXml .= '<plist version="1.0">' . "\n";
$plistXml .= buildPlist($itunesMetadata, 0) . "\n";
$plistXml .= '</plist>' . "\n";

// --- Add iTunesMetadata.plist at archive root (next to Payload/) ---
$zip->deleteName('iTunesMetadata.plist');
if (!$zip->addFromString('iTunesMetadata.plist', $plistXml)) {
    $zip->close();
    unlink($tempIpa);
    errorExit('Failed to add iTunesMetadata.plist to archive');
}

// --- Close archive (saves all changes) ---
$zip->close();

// ==================== Stage 6: Serve IPA ====================

$downloadName = ($metadata['bundleDisplayName'] ?? $appDir) . '.ipa';
$finalSize = filesize($tempIpa);

while (ob_get_level()) ob_end_clean();

header('Content-Type: application/octet-stream');
header('Content-Disposition: attachment; filename="' . $downloadName . '"');
header('Content-Length: ' . $finalSize);
header('Accept-Ranges: none');
header('Content-Transfer-Encoding: binary');

readfile($tempIpa);

// ==================== Cleanup ====================

unlink($tempIpa);