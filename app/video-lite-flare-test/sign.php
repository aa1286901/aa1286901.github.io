<?php
declare(strict_types=1);

const VIDEO_LITE_SHA256 = '3ec1fbb79b3e60ef0229e268e358ea9fd5ef2388101b9d5f9d29b0a28ea714a5';
const VIDEO_LITE_BYTES = 46853488;
const ORIGINAL_BUNDLE_ID = 'com.videobrowser.ios';
const FLARESTORE_ORIGIN = 'https://flarestore.app';

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $code, array $result): never
{
    http_response_code($code);
    echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function upload(string $field, string $label, int $maxBytes): string
{
    $file = $_FILES[$field] ?? [];
    $status = $file['error'] ?? UPLOAD_ERR_NO_FILE;
    if (in_array($status, [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) {
        respond(413, ['error' => 'Хостинг ограничил размер файла «' . $label . '».']);
    }
    if ($status !== UPLOAD_ERR_OK || !is_string($file['tmp_name'] ?? null)
        || !is_uploaded_file($file['tmp_name'])) {
        respond(400, ['error' => 'Выберите файл «' . $label . '» и повторите загрузку.']);
    }
    if ($file['size'] < 1 || $file['size'] > $maxBytes) {
        respond(413, ['error' => 'Проверьте размер файла «' . $label . '».']);
    }
    return $file['tmp_name'];
}

function profileBundleId(string $path, string $requestedId): ?string
{
    $decoded = tmpfile();
    if ($decoded === false) throw new RuntimeException('Temporary file unavailable');
    try {
        $output = stream_get_meta_data($decoded)['uri'];
        if (!@openssl_cms_verify($path, OPENSSL_CMS_NOVERIFY | OPENSSL_CMS_BINARY,
            null, [], null, $output, null, null, OPENSSL_ENCODING_DER)) {
            return null;
        }
        $xml = simplexml_load_string(stream_get_contents($decoded), SimpleXMLElement::class, LIBXML_NONET);
        if ($xml === false) return null;
        $ids = $xml->xpath("/plist/dict/key[text()='Entitlements']/following-sibling::*[1]/key[text()='application-identifier']/following-sibling::*[1]");
        $expiry = $xml->xpath("/plist/dict/key[text()='ExpirationDate']/following-sibling::*[1]");
        $bundle = explode('.', (string) ($ids[0] ?? ''), 2)[1] ?? '';
        if (strtotime((string) ($expiry[0] ?? '')) <= time()) return null;

        if ($bundle === '*' || str_ends_with($bundle, '.*')) {
            if ($requestedId === '' || !isBundleId($requestedId)) return null;
            return $bundle === '*' || str_starts_with($requestedId, substr($bundle, 0, -1)) ? $requestedId : null;
        }
        return isBundleId($bundle) && ($requestedId === '' || $requestedId === $bundle) ? $bundle : null;
    } finally {
        fclose($decoded);
    }
}

function isBundleId(string $value): bool
{
    return strlen($value) <= 255 && preg_match('/\A[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+\z/', $value) === 1;
}

function isHttpsSource(string $url): bool
{
    if (strlen($url) > 2048 || filter_var($url, FILTER_VALIDATE_URL) === false) return false;
    $parts = parse_url($url);
    return ($parts['scheme'] ?? '') === 'https' && ($parts['port'] ?? 443) === 443
        && !isset($parts['user']) && !isset($parts['pass']) && !isset($parts['fragment']);
}

function sourcePath(string $id): string
{
    return sys_get_temp_dir() . '/ahmedov-flare-' . $id . '.ipa';
}

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && isset($_GET['source'])) {
    $id = $_GET['source'];
    if (!is_string($id) || !preg_match('/\A[a-f0-9]{64}\z/', $id)) {
        http_response_code(404);
        exit;
    }
    $path = sourcePath($id);
    $modified = @filemtime($path);
    if ($modified === false || $modified + 180 < time() || filesize($path) !== VIDEO_LITE_BYTES) {
        http_response_code(404);
        exit;
    }
    header('Content-Type: application/octet-stream');
    header('Content-Disposition: attachment; filename="VideoLite.ipa"');
    header('Content-Length: ' . VIDEO_LITE_BYTES);
    readfile($path);
    exit;
}

$backendKey = $_SERVER['HTTP_X_VIDEO_LITE_KEY'] ?? '';
$backendKeyHash = getenv('AHMEDOV_FLARE_API_KEY_HASH') ?: '3742442374812293ed33beb8b4f97bd420477949090fd0cae7188ea10d3fcf8f';
if (!is_string($backendKey) || strlen($backendKey) > 128
    || !hash_equals('3742442374812293ed33beb8b4f97bd420477949090fd0cae7188ea10d3fcf8f', hash('sha256', $backendKey))) {
    respond(403, ['error' => 'Подпись выполняется на сервере.']);
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && ($_GET['diagnostics'] ?? '') === '1') {
    $extensions = ['curl' => extension_loaded('curl'), 'openssl' => function_exists('openssl_cms_verify'),
        'xml' => function_exists('simplexml_load_string')];
    $probe = null;
    if ($extensions['curl']) {
        $handle = curl_init(FLARESTORE_ORIGIN . '/sign');
        curl_setopt_array($handle, [CURLOPT_POSTFIELDS => 'app_name=Connectivity+check',
            CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS]);
        $body = curl_exec($handle);
        $probe = ['http' => curl_getinfo($handle, CURLINFO_RESPONSE_CODE), 'curl' => curl_errno($handle),
            'json' => is_string($body) && is_array(json_decode($body, true))];
        curl_close($handle);
    }
    respond(200, ['extensions' => $extensions, 'upstream_probe' => $probe]);
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['error' => 'Подпись выполняется серверным запросом POST.']);
}
if (!$_FILES && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > VIDEO_LITE_BYTES) {
    respond(413, ['error' => 'Сайт не получил файлы. Возможно, превышен лимит загрузки хостинга.']);
}

$stage = 'upload';
try {
    $sourceUrl = $_POST['ipa_url'] ?? '';
    $requestedId = $_POST['bundle_id'] ?? '';
    if (!is_string($sourceUrl) || !is_string($requestedId) || ($requestedId !== '' && !isBundleId($requestedId))) {
        respond(400, ['error' => 'Проверьте параметры ipa_url и bundle_id.']);
    }
    $ipa = null;
    if ($sourceUrl === '') {
        $ipa = upload('ipa', 'Video Lite IPA', VIDEO_LITE_BYTES);
        if (filesize($ipa) !== VIDEO_LITE_BYTES || hash_file('sha256', $ipa) !== VIDEO_LITE_SHA256) {
            respond(422, ['error' => 'Для этого теста нужен исходный IPA Video Lite или прямой URL в поле ipa_url.']);
        }
    } elseif (isset($_FILES['ipa']) || !isHttpsSource($sourceUrl)) {
        respond(400, ['error' => 'Передайте только один источник IPA. Для ipa_url нужна прямая HTTPS-ссылка.']);
    }
    $profile = upload('provision', 'mobileprovision', 1024 * 1024);
    $p12 = upload('p12', 'p12', 1024 * 1024);
    $password = $_POST['p12_password'] ?? '';
    if (!is_string($password) || strlen($password) > 1024) {
        respond(400, ['error' => 'Проверьте пароль сертификата.']);
    }
    $stage = 'profile';
    $bundleId = profileBundleId($profile, $requestedId);
    if ($bundleId === null && $requestedId === '' && $ipa !== null) {
        $bundleId = profileBundleId($profile, ORIGINAL_BUNDLE_ID);
    }
    if ($bundleId === null) {
        respond(422, ['error' => 'Проверьте срок действия профиля и Bundle ID. Для профиля с маской укажите bundle_id.']);
    }

    if ($ipa !== null) {
        $stage = 'source';
        $sourceId = bin2hex(random_bytes(32));
        $sourceFile = sourcePath($sourceId);
        if (!move_uploaded_file($ipa, $sourceFile)) throw new RuntimeException('Cannot stage source IPA');
        register_shutdown_function(static fn() => @unlink($sourceFile));
        if (!chmod($sourceFile, 0600)) throw new RuntimeException('Cannot protect source IPA');
        $sourceUrl = 'https://ahmedov.online/app/video-lite-flare-test/source/' . $sourceId . '.ipa';
    }

    $stage = 'upstream';
    $curl = curl_init(FLARESTORE_ORIGIN . '/sign');
    $response = '';
    curl_setopt_array($curl, [
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 115,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_HTTPHEADER => ['Accept: application/json', 'Expect:'],
        CURLOPT_POSTFIELDS => [
            'ipa_url' => $sourceUrl,
            'p12' => new CURLFile($p12, 'application/x-pkcs12', 'certificate.p12'),
            'provision' => new CURLFile($profile, 'application/octet-stream', 'profile.mobileprovision'),
            'p12_password' => $password,
            'bundle_id' => $bundleId,
            'remove_all_extensions' => $ipa !== null || ($_POST['remove_all_extensions'] ?? '') === 'true' ? 'true' : 'false',
        ],
        CURLOPT_WRITEFUNCTION => static function ($handle, string $chunk) use (&$response): int {
            if (strlen($response) + strlen($chunk) > 65536) return 0;
            $response .= $chunk;
            return strlen($chunk);
        },
    ]);
    $ok = curl_exec($curl);
    $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    $curlError = curl_errno($curl);
    curl_close($curl);

    if ($status === 429) respond(503, ['error' => 'FlareStore ограничил число запросов. Попробуйте позже.']);
    if ($status === 400 || $status === 422) {
        respond(422, ['error' => 'FlareStore отклонил подпись. Проверьте пароль и соответствие .p12 и профиля.']);
    }
    if ($ok === false || $status !== 200) {
        respond(502, ['error' => 'FlareStore не подтвердил подпись.', 'stage' => $stage,
            'upstream_status' => $status, 'curl_errno' => $curlError]);
    }
    $stage = 'response';
    $result = json_decode($response, true, 16, JSON_THROW_ON_ERROR);
    $link = $result['install_url'] ?? '';
    if (is_string($link) && str_starts_with($link, FLARESTORE_ORIGIN)) {
        $link = substr($link, strlen(FLARESTORE_ORIGIN));
    }
    if (($result['success'] ?? false) !== true || !is_string($link)
        || !preg_match('~\A/i/[A-Za-z0-9_-]{1,128}\z~', $link)) {
        throw new RuntimeException('Unexpected FlareStore response');
    }
    $manifest = 'https://ahmedov.online/app/video-lite-flare-test/build/' . substr($link, 3) . '/install.plist';
    respond(200, [
        'install' => FLARESTORE_ORIGIN . $link,
        'ipa_url' => FLARESTORE_ORIGIN . $link . '/app.ipa',
        'manifest_url' => $manifest,
        'itms_services_url' => 'itms-services://?action=download-manifest&url=' . rawurlencode($manifest),
    ]);
} catch (Throwable) {
    respond(502, ['error' => 'Тестовый сервер не получил ссылку установки. Попробуйте ещё раз.', 'stage' => $stage]);
}
