<?php
declare(strict_types=1);

const VIDEO_LITE_SHA256 = '3ec1fbb79b3e60ef0229e268e358ea9fd5ef2388101b9d5f9d29b0a28ea714a5';
const VIDEO_LITE_BYTES = 46853488;
const ORIGINAL_BUNDLE_ID = 'com.videobrowser.ios';
const FLARESTORE_ORIGIN = 'https://flarestore.app';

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

function requireSigningKey(): void
{
    $key = $_SERVER['HTTP_X_VIDEO_LITE_KEY'] ?? '';
    $expected = getenv('AHMEDOV_FLARE_API_KEY_HASH') ?: '3742442374812293ed33beb8b4f97bd420477949090fd0cae7188ea10d3fcf8f';
    if (!is_string($key) || strlen($key) > 128 || !hash_equals($expected, hash('sha256', $key))) {
        respond(403, ['error' => 'Подпись выполняется на сервере.']);
    }
}

final class FlareFailure extends RuntimeException
{
    public function __construct(public int $status, public int $curlError)
    {
        parent::__construct('FlareStore request failed');
    }
}

function requestFlareSignature(string $source, string $p12, string $profile, string $password, string $bundleId, bool $strip): string
{
    $curl = curl_init(FLARESTORE_ORIGIN . '/sign');
    $response = '';
    curl_setopt_array($curl, [
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 115,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_HTTPHEADER => ['Accept: application/json', 'Expect:'],
        CURLOPT_POSTFIELDS => [
            'ipa_url' => $source,
            'p12' => new CURLFile($p12, 'application/x-pkcs12', 'certificate.p12'),
            'provision' => new CURLFile($profile, 'application/octet-stream', 'profile.mobileprovision'),
            'p12_password' => $password,
            'bundle_id' => $bundleId,
            'remove_all_extensions' => $strip ? 'true' : 'false',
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

    if ($ok === false || $status !== 200) throw new FlareFailure($status, $curlError);
    $result = json_decode($response, true, 16, JSON_THROW_ON_ERROR);
    $link = $result['install_url'] ?? '';
    if (is_string($link) && str_starts_with($link, FLARESTORE_ORIGIN)) {
        $link = substr($link, strlen(FLARESTORE_ORIGIN));
    }
    if (($result['success'] ?? false) !== true || !is_string($link)
        || !preg_match('~\A/i/[A-Za-z0-9_-]{1,128}\z~', $link)) {
        throw new RuntimeException('Unexpected FlareStore response');
    }
    return $link;
}
