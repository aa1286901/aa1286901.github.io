<?php
declare(strict_types=1);

require __DIR__ . '/video-lite-flare-test/sign-common.php';
require __DIR__ . '/video-lite-flare-test/live-common.php';
require __DIR__ . '/video-lite-flare-test/ipa-stream.php';

const VK_ENDPOINT = 'https://ahmedov.online/app/vk-install.php';
const VK_BUNDLE = 'com.vk.vkme';
const VK_IPA_BYTES = 212513516;
const VK_IPA_SHA256 = '4a945279a73a1cb7820596fceb4055ca345dd7a10aab009bb0e365f7e247d25c';
const VK_LIFETIME = 3600;
const VK_TEST_LIFETIME = 86400;
const VK_SEED_KEY_HASH = 'e615ee6a9da876c9b78af21f2d000b93c6acf674138a14a5946e8962b2eab593';
const VK_SEED_DEADLINE = 1796454107;

ini_set('display_errors', '0');
umask(0077);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');

function vkConfig(string $root): ?array
{
    $keys = ['client_id', 'client_secret', 'refresh_token', 'ipa_id', 'p12_id', 'profile_id', 'p12_password'];
    $file = $root . '/drive-config.json';
    if (!is_file($file) || is_link($file) || ((int) fileperms($file) & 077) !== 0) return null;
    $config = json_decode((string) file_get_contents($file), true);
    foreach ($keys as $key) {
        if (!is_string($config[$key] ?? null) || $config[$key] === '') return null;
    }
    foreach (['ipa_id', 'p12_id', 'profile_id'] as $key) {
        if (!preg_match('/\A[A-Za-z0-9_-]{12,128}\z/', $config[$key])) return null;
    }
    return $config;
}

function driveAccessToken(array $config): string
{
    $curl = curl_init('https://oauth2.googleapis.com/token');
    curl_setopt_array($curl, [
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POSTFIELDS => http_build_query([
            'client_id' => $config['client_id'],
            'client_secret' => $config['client_secret'],
            'refresh_token' => $config['refresh_token'],
            'grant_type' => 'refresh_token',
        ]),
    ]);
    $reply = curl_exec($curl);
    $http = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    curl_close($curl);
    $token = is_string($reply) ? json_decode($reply, true)['access_token'] ?? '' : '';
    if ($http !== 200 || !is_string($token) || !preg_match('/\A[A-Za-z0-9._~-]+\z/', $token)) {
        throw new RuntimeException('Drive authentication failed');
    }
    return $token;
}

function vkDownload(string $url, string $path, int $limit, int $timeout, array $headers = []): void
{
    $output = fopen($path, 'xb');
    if ($output === false) throw new RuntimeException('Cannot stage Drive input');
    $written = 0;
    $curl = curl_init($url);
    try {
        curl_setopt_array($curl, [
            CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
            CURLOPT_CONNECTTIMEOUT => 10,
            CURLOPT_TIMEOUT => $timeout,
            CURLOPT_HTTPHEADER => $headers,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_WRITEFUNCTION => static function ($handle, string $chunk) use ($output, $limit, &$written): int {
                if ($written + strlen($chunk) > $limit) return 0;
                $count = (int) fwrite($output, $chunk);
                $written += $count;
                return $count;
            },
        ]);
        if (curl_exec($curl) === false || curl_getinfo($curl, CURLINFO_RESPONSE_CODE) !== 200 || $written === 0) {
            throw new RuntimeException('Drive input download failed');
        }
    } finally {
        curl_close($curl);
        fclose($output);
    }
}

function driveDownload(string $id, string $token, string $path, int $limit, int $timeout): void
{
    vkDownload('https://www.googleapis.com/drive/v3/files/' . rawurlencode($id) . '?alt=media&supportsAllDrives=true',
        $path, $limit, $timeout, ['Authorization: Bearer ' . $token]);
}

function vkTestInputs(string $root): bool
{
    $ready = @filemtime($root . '/test/ready');
    return $ready !== false && $ready + VK_TEST_LIFETIME > time();
}

function vkRemoveTestInputs(string $dir): void
{
    foreach (['ready', 'source.ipa', 'cert.p12', 'profile.mobileprovision', 'password'] as $file) {
        if (is_file($dir . '/' . $file)) @unlink($dir . '/' . $file);
    }
    if (is_dir($dir)) @rmdir($dir);
}

function vkSeedTest(string $root): never
{
    $key = $_SERVER['HTTP_X_VK_SEED_KEY'] ?? '';
    if (time() >= VK_SEED_DEADLINE || strlen($key) !== 64 || !hash_equals(VK_SEED_KEY_HASH, hash('sha256', $key))) {
        respond(404, []);
    }
    $data = json_decode((string) file_get_contents('php://input', false, null, 0, 16000), true);
    $password = $data['password'] ?? '';
    if (!is_string($password) || $password === '' || strlen($password) > 1024) respond(422, []);
    $files = [
        'ipa' => ['source.ipa', VK_IPA_BYTES],
        'p12' => ['cert.p12', 1024 * 1024],
        'profile' => ['profile.mobileprovision', 1024 * 1024],
    ];
    foreach ($files as $field => $file) {
        $url = $data[$field] ?? '';
        if (!is_string($url) || !isHttpsSource($url)
            || !preg_match('~\Ahttps://sdmntpr[a-z0-9]+\.oaiusercontent\.com/files/[a-f0-9-]+/raw\?~', $url)) {
            respond(422, ['error' => 'Некорректная ссылка для закрытой загрузки.']);
        }
    }
    $test = $root . '/test';
    $staging = $root . '/test-staging';
    try {
        privateFolder($root);
        $lock = fopen($root . '/lock', 'c');
        if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) respond(429, []);
        if (vkTestInputs($root)) respond(200, ['available' => true]);
        vkRemoveTestInputs($test);
        vkRemoveTestInputs($staging);
        privateFolder($staging);
        ignore_user_abort(true);
        set_time_limit(240);
        foreach ($files as $field => [$filename, $limit]) {
            vkDownload($data[$field], $staging . '/' . $filename, $limit, 165);
        }
        $source = $staging . '/source.ipa';
        if (filesize($source) !== VK_IPA_BYTES || hash_file('sha256', $source) !== VK_IPA_SHA256
            || !openssl_pkcs12_read((string) file_get_contents($staging . '/cert.p12'), $cert, $password)
            || (profileBundleId($staging . '/profile.mobileprovision', '') ?? profileBundleId($staging . '/profile.mobileprovision', VK_BUNDLE)) === null) {
            throw new RuntimeException('Invalid test inputs');
        }
        if (file_put_contents($staging . '/password', $password) === false || !touch($staging . '/ready')
            || !rename($staging, $test)) throw new RuntimeException('Test staging failed');
        respond(200, ['available' => true]);
    } catch (Throwable $error) {
        vkRemoveTestInputs($staging);
        error_log('VK test setup: ' . $error->getMessage());
        respond(502, ['error' => 'Хостинг не смог получить тестовые файлы.']);
    }
}

function vkCachedInstall(string $root, string $jobs): ?array
{
    $cached = trim((string) @file_get_contents($root . '/last-ready'));
    if (!preg_match('/\A[a-f0-9]{32}\z/', $cached)) return null;
    $state = vkJobState($jobs . '/' . $cached);
    return ($state['stage'] ?? '') === 'ready' ? $state : null;
}

function vkJobState(string $dir): ?array
{
    $file = $dir . '/status.json';
    $modified = @filemtime($file);
    if ($modified === false || $modified + VK_LIFETIME < time()) return null;
    $state = json_decode((string) file_get_contents($file), true);
    return is_array($state) ? $state : null;
}

function vkInstallation(string $job): array
{
    $manifest = VK_ENDPOINT . '?action=manifest&job=' . $job;
    return ['install_url' => 'itms-services://?action=download-manifest&url=' . rawurlencode($manifest)];
}

$docroot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
if ($docroot === false) respond(503, ['error' => 'Хранилище подготовки недоступно.']);
$root = dirname($docroot) . '/.ahmedov-vk-install';
$jobs = $root . '/jobs';
$method = $_SERVER['REQUEST_METHOD'] ?? '';
$action = $_GET['action'] ?? '';

if ($method === 'POST' && $action === 'test-seed') vkSeedTest($root);
if ($method === 'GET' && $action === 'availability') {
    $configured = extension_loaded('curl') && function_exists('openssl_cms_verify')
        && function_exists('simplexml_load_string')
        && (vkConfig($root) !== null || vkTestInputs($root) || vkCachedInstall($root, $jobs) !== null);
    respond(200, ['available' => $configured]);
}

$id = $_GET['job'] ?? '';
if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)) respond(404, ['stage' => 'missing']);
$dir = $jobs . '/' . $id;
if ($method === 'GET' || $method === 'HEAD') {
    $state = vkJobState($dir);
    if ($state === null) respond(404, ['stage' => 'missing']);
    if ($action === 'source') {
        $token = $_GET['token'] ?? '';
        $key = @file_get_contents($dir . '/source-key');
        if (($state['stage'] ?? '') !== 'signing' || !is_string($token) || strlen($token) !== 64
            || $key === false || !hash_equals($key, hash('sha256', $token))) respond(404, []);
        $file = @fopen($dir . '/source.ipa', 'rb');
        $stat = $file ? fstat($file) : false;
        if (!$stat || $stat['size'] !== VK_IPA_BYTES || $stat['mtime'] + 240 < time()) respond(404, []);
        streamVideoIpa($file, VK_IPA_BYTES, $method, 'VK-Messenger.ipa');
        exit;
    }
    if ($action === 'status') respond(200, $state);
    if (($state['stage'] ?? '') !== 'ready') respond(404, []);
    if ($action === 'manifest') {
        header('Content-Type: application/xml; charset=utf-8');
        if ($method === 'GET') readfile($dir . '/install.plist');
        exit;
    }
    if ($action === 'ipa' && ($file = @fopen($dir . '/signed.ipa', 'rb'))) {
        streamVideoIpa($file, (int) fstat($file)['size'], $method, 'VK-Messenger.ipa');
        exit;
    }
    respond(404, []);
}

if ($method !== 'POST' || $action !== 'start') respond(405, []);
if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://ahmedov.online' || ($_SERVER['HTTP_X_INSTALL_FLOW'] ?? '') !== '1') {
    respond(403, ['error' => 'Откройте каталог на ahmedov.online.']);
}
$config = vkConfig($root);

$inputs = [];
$started = false;
try {
    privateFolder($root);
    $lock = fopen($root . '/lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
        respond(429, ['error' => 'Уже идёт подготовка VK Мессенджера. Попробуйте чуть позже.']);
    }
    privateFolder($jobs);
    foreach (glob($jobs . '/*', GLOB_ONLYDIR) ?: [] as $old) {
        if (filemtime($old) + VK_LIFETIME < time()) removeJob($old);
    }
    $cached = vkCachedInstall($root, $jobs);
    if ($cached !== null) respond(200, $cached);
    $test = $config === null;
    if ($test && !vkTestInputs($root)) {
        vkRemoveTestInputs($root . '/test');
        respond(503, ['error' => 'Доступ к файлам Google Drive ещё не настроен.']);
    }
    $last = @filemtime($root . '/last-job');
    if ($last && $last + 30 > time()) respond(429, ['error' => 'Подождите немного перед повторной попыткой.']);
    if (is_dir($dir)) respond(409, ['error' => 'Задача уже существует.']);
    privateFolder($dir);
    touch($root . '/last-job');
    $started = true;
    ignore_user_abort(true);
    set_time_limit(300);
    $sourceToken = bin2hex(random_bytes(32));
    $source = $dir . '/source.ipa';
    $sourceKey = $dir . '/source-key';
    $p12 = $dir . '/cert.p12';
    $profile = $dir . '/profile.mobileprovision';
    $inputs = [$p12, $profile, $source, $sourceKey];
    register_shutdown_function(static function () use ($inputs): void {
        foreach ($inputs as $path) if (is_file($path)) @unlink($path);
    });

    jobState($dir, 'preparing');
    if ($test) {
        $folder = $root . '/test';
        $password = file_get_contents($folder . '/password');
        if (!is_string($password) || !rename($folder . '/cert.p12', $p12)
            || !rename($folder . '/profile.mobileprovision', $profile)
            || !rename($folder . '/source.ipa', $source)) throw new RuntimeException('Test inputs unavailable');
        vkRemoveTestInputs($folder);
    } else {
        $password = $config['p12_password'];
        $token = driveAccessToken($config);
        driveDownload($config['p12_id'], $token, $p12, 1024 * 1024, 20);
        driveDownload($config['profile_id'], $token, $profile, 1024 * 1024, 20);
        driveDownload($config['ipa_id'], $token, $source, VK_IPA_BYTES, 85);
    }
    $bundleId = profileBundleId($profile, '') ?? profileBundleId($profile, VK_BUNDLE);
    if ($bundleId === null || !openssl_pkcs12_read((string) file_get_contents($p12), $certificate, $password)) {
        throw new RuntimeException('Invalid signing inputs');
    }
    unset($certificate);
    if (filesize($source) !== VK_IPA_BYTES || hash_file('sha256', $source) !== VK_IPA_SHA256) {
        throw new RuntimeException('Unexpected VK IPA');
    }
    touch($source);
    if (file_put_contents($sourceKey, hash('sha256', $sourceToken)) === false) {
        throw new RuntimeException('Cannot authorize IPA transfer');
    }

    jobState($dir, 'signing');
    $link = requestFlareSignature(VK_ENDPOINT . '?action=source&job=' . $id . '&token=' . $sourceToken,
        $p12, $profile, $password, $bundleId, true);
    foreach ($inputs as $path) @unlink($path);

    jobState($dir, 'packaging');
    $version = signedVersion($link, $bundleId);
    $signed = fopen($dir . '/signed.ipa', 'wb+');
    if ($signed === false) throw new RuntimeException('Cannot store signed output');
    try {
        downloadFlare($link . '/app.ipa', $signed, 320 * 1024 * 1024);
        if (fread($signed, 4) !== "PK\x03\x04") throw new RuntimeException('Invalid signed IPA');
    } finally {
        fclose($signed);
    }
    $ipa = VK_ENDPOINT . '?action=ipa&job=' . $id;
    if (file_put_contents($dir . '/install.plist', installationManifest($ipa, $bundleId, $version, 'VK Мессенджер')) === false) {
        throw new RuntimeException('Cannot store manifest');
    }
    $result = vkInstallation($id);
    jobState($dir, 'ready', $result);
    file_put_contents($root . '/last-ready', $id);
    respond(200, ['stage' => 'ready'] + $result);
} catch (Throwable $error) {
    error_log('VK installation: ' . $error->getMessage());
    $message = $error instanceof FlareFailure ? 'FlareStore не подтвердил подпись.' : 'Сервер не смог подготовить установку.';
    if ($started) {
        @unlink($dir . '/signed.ipa');
        @unlink($dir . '/install.plist');
        try {
            jobState($dir, 'error', ['error' => $message]);
        } catch (Throwable) {}
    }
    respond(502, ['error' => $message]);
}
