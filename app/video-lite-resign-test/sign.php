<?php
declare(strict_types=1);

const APP_TITLE = 'Video Lite';
const BUNDLE_ID = 'com.videobrowser.ios';
const BUILD = '629200';
const TIME_WINDOW = 600;

ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function fail(int $status, string $message): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

function httpsUrl(string $url): bool
{
    $parts = parse_url($url);
    return ($parts['scheme'] ?? '') === 'https' && !empty($parts['host'])
        && !isset($parts['user']) && !isset($parts['pass'])
        && !isset($parts['query']) && !isset($parts['fragment']);
}

function token(array $config, string $purpose, int $expires, string $value): string
{
    return hash_hmac('sha256', "$purpose:$expires:$value", $config['link_key']);
}

function publicLink(array $config, string $action, string $value): string
{
    $expires = time() + TIME_WINDOW;
    return $config['public_endpoint'] . '?' . http_build_query([
        'action' => $action,
        'value' => $value,
        'expires' => $expires,
        'sig' => token($config, $action, $expires, $value),
    ]);
}

function authorizedLink(array $config, string $action): string
{
    $value = $_GET['value'] ?? null;
    $signature = $_GET['sig'] ?? null;
    $expiry = $_GET['expires'] ?? null;
    if (!is_string($value) || !is_string($signature) || !is_string($expiry) || !ctype_digit($expiry)
        || (int) $expiry < time() || (int) $expiry > time() + TIME_WINDOW
        || !hash_equals(token($config, $action, (int) $expiry, $value), $signature)) {
        fail(404, 'Ссылка недействительна или истекла.');
    }
    return $value;
}

function b64url(string $data): string
{
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function request(string $url, array $options, int $limit, $destination = null): string
{
    $bytes = 0;
    $response = '';
    $curl = curl_init($url);
    curl_setopt_array($curl, $options + [
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 40,
        CURLOPT_WRITEFUNCTION => static function ($handle, string $chunk) use (&$bytes, &$response, $limit, $destination): int {
            $length = strlen($chunk);
            $bytes += $length;
            if ($bytes > $limit) return 0;
            if ($destination !== null) return (int) fwrite($destination, $chunk);
            $response .= $chunk;
            return $length;
        },
    ]);
    $ok = curl_exec($curl);
    $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    curl_close($curl);
    if ($ok === false || $status !== 200 || $bytes === 0) throw new RuntimeException('Request failed');
    return $response;
}

function driveAccessToken(array $config): string
{
    $account = json_decode(file_get_contents($config['drive_service_account_file']), true, 16, JSON_THROW_ON_ERROR);
    $audience = 'https://oauth2.googleapis.com/token';
    $now = time();
    $jwt = b64url('{"alg":"RS256","typ":"JWT"}') . '.' . b64url(json_encode([
        'iss' => $account['client_email'],
        'scope' => 'https://www.googleapis.com/auth/drive.readonly',
        'aud' => $audience,
        'iat' => $now,
        'exp' => $now + 300,
    ], JSON_THROW_ON_ERROR));
    if (!openssl_sign($jwt, $signature, $account['private_key'], OPENSSL_ALGO_SHA256)) {
        throw new RuntimeException('Drive identity unavailable');
    }
    $response = request($audience, [CURLOPT_POSTFIELDS => http_build_query([
        'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        'assertion' => $jwt . '.' . b64url($signature),
    ])], 32768);
    $token = json_decode($response, true, 8, JSON_THROW_ON_ERROR)['access_token'] ?? '';
    if (!is_string($token) || $token === '') throw new RuntimeException('Drive authorization failed');
    return $token;
}

function driveFile(string $id, string $token, int $limit, $destination): void
{
    if (!preg_match('/\A[A-Za-z0-9_-]{10,100}\z/', $id)) throw new RuntimeException('Invalid Drive file ID');
    request('https://www.googleapis.com/drive/v3/files/' . $id . '?alt=media&supportsAllDrives=true', [
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $token],
        CURLOPT_TIMEOUT => 80,
    ], $limit, $destination);
    rewind($destination);
}

function profileBundleId($profile): ?string
{
    $decoded = tmpfile();
    if ($decoded === false) throw new RuntimeException('Temporary files unavailable');
    try {
        if (!@openssl_cms_verify(stream_get_meta_data($profile)['uri'], OPENSSL_CMS_NOVERIFY | OPENSSL_CMS_BINARY,
            null, [], null, stream_get_meta_data($decoded)['uri'], null, null, OPENSSL_ENCODING_DER)) {
            throw new RuntimeException('Invalid provisioning profile');
        }
        $xml = simplexml_load_string(stream_get_contents($decoded), SimpleXMLElement::class, LIBXML_NONET);
        if ($xml === false) throw new RuntimeException('Invalid provisioning profile');
        $ids = $xml->xpath("/plist/dict/key[text()='Entitlements']/following-sibling::*[1]/key[text()='application-identifier']/following-sibling::*[1]");
        $expires = $xml->xpath("/plist/dict/key[text()='ExpirationDate']/following-sibling::*[1]");
        $appId = explode('.', (string) ($ids[0] ?? ''), 2)[1] ?? '';
        if (strtotime((string) ($expires[0] ?? '')) <= time()) return null;
        if ($appId === '*' || (str_ends_with($appId, '.*') && str_starts_with(BUNDLE_ID, substr($appId, 0, -1)))) {
            return BUNDLE_ID;
        }
        return isBundleId($appId) ? $appId : null;
    } finally {
        fclose($decoded);
    }
}

function isBundleId(string $value): bool
{
    return strlen($value) <= 255 && preg_match('/\A[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+\z/', $value) === 1;
}

function removeExtensions(string $path): void
{
    $zip = new ZipArchive();
    if ($zip->open($path) !== true) throw new RuntimeException('Invalid source IPA');
    try {
        for ($index = $zip->numFiles - 1; $index >= 0; --$index) {
            $entry = $zip->getNameIndex($index);
            if ($entry !== false && preg_match('~\APayload/[^/]+\.app/(?:PlugIns|Extensions)(?:/|\z)~', $entry)
                && !$zip->deleteIndex($index)) {
                throw new RuntimeException('Extension removal failed');
            }
        }
    } finally {
        if (!$zip->close()) throw new RuntimeException('Could not save source IPA');
    }
}

function manifest(string $ipa, string $bundleId): void
{
    $url = htmlspecialchars($ipa, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    header('Content-Type: text/xml; charset=utf-8');
    echo <<<XML
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "https://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>items</key><array><dict>
<key>assets</key><array><dict><key>kind</key><string>software-package</string><key>url</key><string>{$url}</string></dict></array>
<key>metadata</key><dict>
<key>bundle-identifier</key><string>
XML;
    echo $bundleId . '</string><key>bundle-version</key><string>' . BUILD
        . '</string><key>kind</key><string>software</string><key>title</key><string>' . APP_TITLE
        . '</string></dict></dict></array></dict></plist>';
}

$configPath = getenv('AHMEDOV_RESIGN_TEST_CONFIG');
if (!$configPath || !is_readable($configPath)) fail(503, 'Тестовый сервер подписи ещё не настроен.');
$config = require $configPath;
if (!is_array($config) || !is_string($config['link_key'] ?? null) || strlen($config['link_key']) < 32
    || !httpsUrl($config['public_endpoint'] ?? '') || !httpsUrl($config['resign_base_url'] ?? '')) {
    fail(503, 'Тестовый сервер подписи настроен не полностью.');
}
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';
$base = rtrim($config['resign_base_url'], '/');

try {
    if ($method === 'GET' && $action === 'manifest') {
        [$uuid, $bundleId] = array_pad(explode('|', authorizedLink($config, 'manifest'), 2), 2, '');
        if (!isBundleId($bundleId) || !preg_match('/\A[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\z/', $uuid)) fail(404, 'Сборка не найдена.');
        manifest($base . '/download/' . $uuid . '/resigned.ipa', $bundleId);
        exit;
    }
    if ($method === 'GET' && $action === 'source') {
        if (authorizedLink($config, 'source') !== 'video-lite') fail(404, 'Файл не найден.');
        $ipa = tempnam(sys_get_temp_dir(), 'ahmedov-ipa-');
        if ($ipa === false) throw new RuntimeException('Temporary files unavailable');
        try {
            $download = fopen($ipa, 'wb');
            if ($download === false) throw new RuntimeException('Temporary file unavailable');
            try {
                driveFile($config['ipa_file_id'], driveAccessToken($config), 64 * 1024 * 1024, $download);
            } finally {
                fclose($download);
            }
            if (!empty($config['strip_extensions'])) removeExtensions($ipa);
            header('Content-Type: application/octet-stream');
            header('Content-Length: ' . filesize($ipa));
            readfile($ipa);
        } finally {
            unlink($ipa);
        }
        exit;
    }
    if ($method !== 'POST' || $action !== '') fail(405, 'Метод запроса не поддерживается.');
    $key = $_SERVER['HTTP_X_TEST_KEY'] ?? '';
    if (strlen($key) > 128 || !hash_equals($config['test_key_hash'] ?? '', hash('sha256', $key))) {
        fail(403, 'Неверный код доступа к тесту.');
    }

    $lock = fopen($config['lock_file'], 'c');
    if ($lock === false) throw new RuntimeException('Signing lock unavailable');
    if (!flock($lock, LOCK_EX | LOCK_NB)) fail(409, 'Подпись уже выполняется. Попробуйте чуть позже.');
    $certificate = tmpfile();
    $profile = tmpfile();
    if ($certificate === false || $profile === false) throw new RuntimeException('Temporary files unavailable');

    try {
        $access = driveAccessToken($config);
        driveFile($config['profile_file_id'], $access, 1024 * 1024, $profile);
        $bundleId = profileBundleId($profile);
        if ($bundleId === null) fail(422, 'Профиль истёк или не разрешает подходящий Bundle ID.');
        driveFile($config['p12_file_id'], $access, 1024 * 1024, $certificate);
        $secret = file_get_contents($config['p12_password_file']);
        if ($secret === false || $secret === '') fail(503, 'Пароль контейнера подписи не настроен на сервере.');

        $raw = request($base . '/resign', [
            CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $config['resign_api_token']],
            CURLOPT_TIMEOUT => 105,
            CURLOPT_POSTFIELDS => [
                'ipa_url' => publicLink($config, 'source', 'video-lite'),
                'bundle_id' => $bundleId,
                'app_name' => APP_TITLE,
                'p12' => new CURLFile(stream_get_meta_data($certificate)['uri'], 'application/x-pkcs12', 'certificate.p12'),
                'mobileprovision' => new CURLFile(stream_get_meta_data($profile)['uri'], 'application/octet-stream', 'profile.mobileprovision'),
                'p12_password' => $secret,
            ],
        ], 65536);
        $result = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
        $uuid = $result['uuid'] ?? '';
        if (!is_string($uuid) || !preg_match('/\A[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\z/', $uuid)
            || ($result['bundle_id'] ?? '') !== $bundleId
            || ($result['ipa_url'] ?? '') !== $base . '/download/' . $uuid . '/resigned.ipa') {
            throw new RuntimeException('Unexpected signing response');
        }
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['manifest' => publicLink($config, 'manifest', $uuid . '|' . $bundleId)], JSON_THROW_ON_ERROR);
    } finally {
        fclose($certificate);
        fclose($profile);
        fclose($lock);
    }
} catch (Throwable) {
    fail(502, 'Не удалось получить файлы или завершить подпись. Проверьте настройки сервера и профиль расширения.');
}
