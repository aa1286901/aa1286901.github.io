<?php
declare(strict_types=1);

require __DIR__ . '/sign-common.php';
require __DIR__ . '/ipa-stream.php';

const LIVE_BASE = 'https://ahmedov.online/app/video-lite-flare-test/';
const INPUT_LIFETIME = 7200;
const JOB_LIFETIME = 3600;

ini_set('display_errors', '0');
umask(0077);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function privateFolder(string $dir): void
{
    if ((!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir))
        || is_link($dir) || ((int) fileperms($dir) & 077) !== 0) {
        throw new RuntimeException('Private storage unavailable');
    }
}

function jobState(string $dir, string $stage, array $extra = []): void
{
    $file = $dir . '/status.json';
    $json = json_encode(['stage' => $stage] + $extra, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    if (file_put_contents($file . '.tmp', $json) === false || !rename($file . '.tmp', $file)) {
        throw new RuntimeException('Cannot write job status');
    }
}

function removeJob(string $dir): void
{
    foreach (['status.json', 'status.json.tmp', 'signed.ipa', 'install.plist'] as $name) {
        $path = $dir . '/' . $name;
        if (is_file($path)) unlink($path);
    }
    rmdir($dir);
}

function downloadFlare(string $resource, $output, int $limit): int
{
    $request = curl_init(FLARESTORE_ORIGIN . $resource);
    $size = 0;
    curl_setopt_array($request, [
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 70,
        CURLOPT_WRITEFUNCTION => static function ($handle, string $bytes) use ($output, $limit, &$size): int {
            if ($size + strlen($bytes) > $limit) return 0;
            $written = fwrite($output, $bytes);
            $size += (int) $written;
            return (int) $written;
        },
    ]);
    $ok = curl_exec($request);
    $http = curl_getinfo($request, CURLINFO_RESPONSE_CODE);
    curl_close($request);
    if ($ok === false || $http !== 200 || $size === 0) throw new RuntimeException('FlareStore output unavailable');
    rewind($output);
    return $size;
}

function installationManifest(string $ipaUrl, string $bundleId, string $version): string
{
    $url = htmlspecialchars($ipaUrl, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    return <<<XML
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>items</key><array><dict>
<key>assets</key><array><dict>
<key>kind</key><string>software-package</string><key>url</key><string>{$url}</string>
</dict></array>
<key>metadata</key><dict>
<key>bundle-identifier</key><string>{$bundleId}</string>
<key>bundle-version</key><string>{$version}</string>
<key>kind</key><string>software</string><key>title</key><string>Video Lite</string>
</dict></dict></array></dict></plist>
XML;
}

function signedVersion(string $installPath, string $bundleId): string
{
    $temp = tmpfile();
    if ($temp === false) throw new RuntimeException('Temporary file unavailable');
    try {
        downloadFlare($installPath . '/manifest.plist', $temp, 32768);
        $xml = @simplexml_load_string(stream_get_contents($temp), SimpleXMLElement::class, LIBXML_NONET);
        $metadata = $xml === false ? [] : $xml->xpath("/plist/dict/key[text()='items']/following-sibling::array[1]/dict[1]/key[text()='metadata']/following-sibling::dict[1]");
        $dict = $metadata[0] ?? null;
        $actualBundle = (string) ($dict?->xpath("key[text()='bundle-identifier']/following-sibling::string[1]")[0] ?? '');
        $version = (string) ($dict?->xpath("key[text()='bundle-version']/following-sibling::string[1]")[0] ?? '');
        if ($actualBundle !== $bundleId || !preg_match('/\A[0-9][A-Za-z0-9.-]{0,63}\z/', $version)) {
            throw new RuntimeException('Unexpected signed metadata');
        }
        return $version;
    } finally {
        fclose($temp);
    }
}

$method = $_SERVER['REQUEST_METHOD'] ?? '';
$action = $_GET['action'] ?? '';
$docroot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
if ($docroot === false) respond(503, ['error' => 'Хранилище подготовки недоступно.']);
$root = dirname($docroot) . '/.ahmedov-video-lite/live';
$input = $root . '/input';
$jobs = $root . '/jobs';

if ($method === 'POST' && $action === 'seed') {
    requireSigningKey();
    $ipa = upload('ipa', 'IPA', VIDEO_LITE_BYTES);
    $cert = upload('p12', 'P12', 1024 * 1024);
    $profile = upload('provision', 'Профиль', 1024 * 1024);
    $secret = $_POST['p12_password'] ?? null;
    if (!is_string($secret) || strlen($secret) > 1024 || filesize($ipa) !== VIDEO_LITE_BYTES
        || hash_file('sha256', $ipa) !== VIDEO_LITE_SHA256) {
        respond(422, ['error' => 'Входные файлы не прошли проверку.']);
    }
    try {
        privateFolder(dirname($root));
        privateFolder($root);
        privateFolder($input);
        $lock = fopen($root . '/lock', 'c');
        if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) respond(409, ['error' => 'Подпись выполняется.']);
        @unlink($input . '/ready');
        foreach (['source.ipa' => $ipa, 'cert.p12' => $cert, 'profile.mobileprovision' => $profile] as $name => $path) {
            $destination = $input . '/' . $name;
            if (!move_uploaded_file($path, $destination) || !chmod($destination, 0600)) {
                throw new RuntimeException('Cannot store inputs');
            }
        }
        if (file_put_contents($input . '/password', $secret) === false || !touch($input . '/ready')) {
            throw new RuntimeException('Cannot activate input cache');
        }
        respond(200, ['cache_expires_in' => INPUT_LIFETIME]);
    } catch (Throwable) {
        respond(503, ['error' => 'Хостинг не сохранил закрытый комплект подписи.']);
    }
}

$id = $_GET['job'] ?? '';
if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)) respond(404, ['stage' => 'missing']);
$dir = $jobs . '/' . $id;
if ($method === 'GET' || $method === 'HEAD') {
    $status = @file_get_contents($dir . '/status.json');
    if ($status === false || filemtime($dir . '/status.json') + JOB_LIFETIME < time()) {
        respond(404, ['stage' => 'missing']);
    }
    if ($action === 'status') {
        echo $status;
        exit;
    }
    $state = json_decode($status, true);
    if (($state['stage'] ?? '') !== 'ready') respond(404, ['stage' => 'missing']);
    if ($action === 'manifest') {
        header('Content-Type: text/xml; charset=utf-8');
        if ($method === 'GET') readfile($dir . '/install.plist');
        exit;
    }
    if ($action === 'ipa' && ($file = @fopen($dir . '/signed.ipa', 'rb'))) {
        streamVideoIpa($file, (int) fstat($file)['size'], $method);
        exit;
    }
    respond(404, ['stage' => 'missing']);
}
if ($method !== 'POST' || $action !== 'start') respond(405, ['error' => 'Недопустимый запрос.']);
if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://ahmedov.online'
    || ($_SERVER['HTTP_X_VIDEO_LITE_FLOW'] ?? '') !== '1') {
    respond(403, ['error' => 'Откройте страницу на ahmedov.online.']);
}

try {
    privateFolder($root);
    $lock = fopen($root . '/lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
        respond(429, ['error' => 'Уже идёт подготовка другой сборки. Попробуйте чуть позже.']);
    }
    $ready = @filemtime($input . '/ready');
    if (!$ready || $ready + INPUT_LIFETIME < time()) {
        foreach (['ready', 'source.ipa', 'cert.p12', 'profile.mobileprovision', 'password'] as $name) {
            if (is_file($input . '/' . $name)) unlink($input . '/' . $name);
        }
        respond(503, ['error' => 'Срок доступа к тестовым файлам истёк. Обновите комплект подписи.']);
    }
    privateFolder($jobs);
    foreach (glob($jobs . '/*', GLOB_ONLYDIR) ?: [] as $old) {
        if (filemtime($old) + JOB_LIFETIME < time()) removeJob($old);
    }
    $last = @filemtime($root . '/last-job');
    if ($last && $last + 20 > time()) {
        respond(429, ['error' => 'Подождите немного перед повторной подписью.']);
    }
    if (is_dir($dir)) respond(409, ['error' => 'Задача уже существует.']);
    privateFolder($dir);
    touch($root . '/last-job');
    ignore_user_abort(true);
    jobState($dir, 'preparing');

    $profile = $input . '/profile.mobileprovision';
    $bundleId = profileBundleId($profile, '') ?? profileBundleId($profile, ORIGINAL_BUNDLE_ID);
    $password = file_get_contents($input . '/password');
    if ($bundleId === null || $password === false) throw new RuntimeException('Invalid signing inputs');
    $sourceId = bin2hex(random_bytes(32));
    $source = sourcePath($sourceId);
    if (!copy($input . '/source.ipa', $source)) throw new RuntimeException('Could not stage IPA');
    register_shutdown_function(static fn() => @unlink($source));

    jobState($dir, 'signing');
    $link = requestFlareSignature(LIVE_BASE . 'source/' . $sourceId . '.ipa',
        $input . '/cert.p12', $profile, $password, $bundleId, true);
    jobState($dir, 'packaging');
    $version = signedVersion($link, $bundleId);
    $signed = fopen($dir . '/signed.ipa', 'wb+');
    if ($signed === false) throw new RuntimeException('Cannot store signed output');
    try {
        downloadFlare($link . '/app.ipa', $signed, 64 * 1024 * 1024);
        if (fread($signed, 4) !== "PK\x03\x04") throw new RuntimeException('Invalid signed IPA');
    } finally {
        fclose($signed);
    }
    $download = LIVE_BASE . 'live/' . $id . '/app.ipa';
    $manifestUrl = LIVE_BASE . 'live/' . $id . '/install.plist';
    if (file_put_contents($dir . '/install.plist', installationManifest($download, $bundleId, $version)) === false) {
        throw new RuntimeException('Could not create manifest');
    }
    $result = ['install_url' => 'itms-services://?action=download-manifest&url=' . rawurlencode($manifestUrl)];
    jobState($dir, 'ready', $result);
    respond(200, ['stage' => 'ready'] + $result);
} catch (Throwable $error) {
    $message = 'Не удалось подготовить сборку. Попробуйте ещё раз.';
    if ($error instanceof FlareFailure) {
        $message = 'FlareStore не подтвердил подпись. Проверьте комплект подписи.';
        error_log('Video Lite signing: provider HTTP ' . $error->status . ', curl ' . $error->curlError);
    } else {
        error_log('Video Lite signing: ' . $error->getMessage());
    }
    if (is_dir($dir)) {
        try {
            jobState($dir, 'error', ['error' => $message]);
        } catch (Throwable) {}
    }
    respond(502, ['error' => $message]);
}
