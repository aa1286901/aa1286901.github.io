<?php
declare(strict_types=1);

ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$id = $_GET['id'] ?? '';
if (!is_string($id) || !preg_match('/\A[A-Za-z0-9_-]{1,128}\z/', $id)) {
    http_response_code(404);
    exit;
}
$origin = 'https://flarestore.app/i/' . $id;
$curl = curl_init($origin . '/manifest.plist');
$payload = '';
curl_setopt_array($curl, [
    CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_CONNECTTIMEOUT => 8,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_WRITEFUNCTION => static function ($handle, string $chunk) use (&$payload): int {
        if (strlen($payload) + strlen($chunk) > 32768) return 0;
        $payload .= $chunk;
        return strlen($chunk);
    },
]);
$ok = curl_exec($curl);
$code = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
curl_close($curl);

if ($ok === false || $code !== 200) {
    http_response_code(in_array($code, [404, 410], true) ? $code : 502);
    exit;
}
$plist = @simplexml_load_string($payload, SimpleXMLElement::class, LIBXML_NONET);
if ($plist === false) {
    http_response_code(502);
    exit;
}
$metadata = $plist->xpath("/plist/dict/key[text()='items']/following-sibling::array[1]/dict[1]/key[text()='metadata']/following-sibling::dict[1]");
$values = $metadata[0] ?? null;
$bundle = (string) ($values?->xpath("key[text()='bundle-identifier']/following-sibling::string[1]")[0] ?? '');
$version = (string) ($values?->xpath("key[text()='bundle-version']/following-sibling::string[1]")[0] ?? '');
if (!preg_match('/\A[A-Za-z0-9.-]{1,255}\z/', $bundle) || !preg_match('/\A[0-9][A-Za-z0-9.-]{0,63}\z/', $version)) {
    http_response_code(502);
    exit;
}

$name = (string) ($values?->xpath("key[text()='title']/following-sibling::string[1]")[0] ?? '');
$title = htmlspecialchars($name !== '' ? $name : 'Приложение', ENT_XML1 | ENT_QUOTES, 'UTF-8');
header('Content-Type: text/xml; charset=utf-8');
echo <<<XML
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "https://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>items</key><array><dict>
<key>assets</key><array><dict>
<key>kind</key><string>software-package</string><key>url</key><string>{$origin}/app.ipa</string>
</dict></array>
<key>metadata</key><dict>
<key>bundle-identifier</key><string>{$bundle}</string>
<key>bundle-version</key><string>{$version}</string>
<key>kind</key><string>software</string><key>title</key><string>{$title}</string>
</dict></dict></array></dict></plist>
XML;
