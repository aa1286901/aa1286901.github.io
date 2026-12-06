<?php
declare(strict_types=1);

require __DIR__ . '/video-lite-flare-test/sign-common.php';
require __DIR__ . '/video-lite-flare-test/live-common.php';
require __DIR__ . '/video-lite-flare-test/ipa-stream.php';
require_once __DIR__ . '/account-storage.php';
require_once __DIR__ . '/catalog-storage.php';

const VK_ENDPOINT = 'https://ahmedov.online/app/vk-install.php';
const VK_BUNDLE = 'com.vk.vkme';
const VK_IPA_BYTES = 212513516;
const VK_IPA_SHA256 = '4a945279a73a1cb7820596fceb4055ca345dd7a10aab009bb0e365f7e247d25c';
const VK_LIFETIME = 3600;

ini_set('display_errors', '0');
umask(0077);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');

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

function vkJobState(string $dir): ?array
{
    $file = $dir . '/status.json';
    $modified = @filemtime($file);
    if ($modified === false || $modified + VK_LIFETIME < time()) return null;
    $state = json_decode((string) file_get_contents($file), true);
    return is_array($state) ? $state : null;
}

function vkClient(string $root): array
{
    if (!isset($_COOKIE['__Secure-ahmedov_account'])) return [];
    startAccountSession($root, false);
    $session = [$_SESSION['account_id'] ?? '', $_SESSION['client_session'] ?? ''];
    session_write_close();
    return $session;
}

function vkJobProduct(string $root, array $binding): ?array
{
    return store($root, static function (array $state) use ($binding): ?array {
        $account = $state['accounts'][$binding['client'] ?? ''] ?? null;
        if (!activeAccount($account) || !isset($account['active_session'], $account['certificate_id'])
            || !hash_equals($binding['session'] ?? '', hash('sha256', $account['active_session']))
            || $account['certificate_id'] !== ($binding['certificate'] ?? null)) return null;
        return catalogProducts($state)[VK_CATALOG_ID] ?? null;
    });
}

function vkManifest(string $ipa, string $bundle, string $version, array $product): string
{
    return installationManifest($ipa, $bundle, $version, $product['title'],
        'https://ahmedov.online/app/icons/vk-messenger-display.png',
        'https://ahmedov.online/app/icons/vk-messenger-full.png');
}

$docroot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
if ($docroot === false) respond(503, ['error' => 'Хранилище подготовки недоступно.']);
$root = dirname($docroot) . '/.ahmedov-vk-install';
$accounts = accountRoot($docroot);
$jobs = $root . '/jobs';
$method = $_SERVER['REQUEST_METHOD'] ?? '';
$action = $_GET['action'] ?? '';

if ($method === 'GET' && $action === 'availability') {
    try {
        $configured = extension_loaded('curl') && function_exists('openssl_cms_verify')
            && function_exists('simplexml_load_string');
        $config = vkConfig($root);
        $read = static fn(array $state) => isset(catalogProducts($state)[VK_CATALOG_ID])
            ? catalogDriveSources($state, $config)[VK_CATALOG_ID] ?? null : null;
        $source = is_dir($accounts) ? store($accounts, $read) : $read([]);
        respond(200, ['available' => $configured && $source !== null]);
    } catch (Throwable) {
        respond(200, ['available' => false]);
    }
}

$id = $_GET['job'] ?? '';
if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)) respond(404, ['stage' => 'missing']);
$dir = $jobs . '/' . $id;
if ($method === 'GET' || $method === 'HEAD') {
    try {
        $state = vkJobState($dir);
        $binding = json_decode((string) @file_get_contents($dir . '/binding.json'), true);
        if ($state === null || !is_array($binding) || ($product = vkJobProduct($accounts, $binding)) === null) {
            respond(404, ['stage' => 'missing']);
        }
        if ($action === 'source') {
            $token = $_GET['token'] ?? '';
            $key = @file_get_contents($dir . '/source-key');
            if (($state['stage'] ?? '') !== 'signing' || !is_string($token) || strlen($token) !== 64
                || $key === false || !hash_equals($key, hash('sha256', $token))) respond(404, []);
            $file = @fopen($dir . '/source.ipa', 'rb');
            $stat = $file ? fstat($file) : false;
            if (!$stat || $stat['size'] !== VK_IPA_BYTES || $stat['mtime'] + 300 < time()) respond(404, []);
            streamVideoIpa($file, VK_IPA_BYTES, $method, 'VK-Messenger.ipa');
            exit;
        }
        if ($action === 'status') {
            [$client, $session] = vkClient($accounts) + ['', ''];
            if ($client !== $binding['client'] || !hash_equals($binding['session'], hash('sha256', $session))) {
                respond(404, ['stage' => 'missing']);
            }
            respond(200, $state);
        }
        $token = $_GET['token'] ?? '';
        if (($state['stage'] ?? '') !== 'ready' || !is_string($token) || strlen($token) !== 64
            || !hash_equals($binding['delivery'], hash('sha256', $token))) respond(404, []);
        if ($action === 'manifest') {
            $manifest = @file_get_contents($dir . '/install.plist');
            if ($manifest === false) respond(404, []);
            if (!str_contains($manifest, '<string>display-image</string>')) {
                [$bundle, $version] = installationManifestIdentity($manifest);
                $ipa = VK_ENDPOINT . '?action=ipa&job=' . $id . '&token=' . $token;
                $manifest = vkManifest($ipa, $bundle, $version, $product);
            }
            header('Content-Type: application/xml; charset=utf-8');
            if ($method === 'GET') echo $manifest;
            exit;
        }
        if ($action === 'ipa' && ($file = @fopen($dir . '/signed.ipa', 'rb'))) {
            streamVideoIpa($file, (int) fstat($file)['size'], $method, 'VK-Messenger.ipa');
            exit;
        }
    } catch (Throwable $error) {
        error_log('VK delivery: ' . get_class($error));
    }
    respond(404, []);
}

if ($method !== 'POST' || $action !== 'start') respond(405, []);
if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://ahmedov.online' || ($_SERVER['HTTP_X_INSTALL_FLOW'] ?? '') !== '1') {
    respond(403, ['error' => 'Откройте каталог на ahmedov.online.']);
}

$started = false;
try {
    privateDirectory($accounts);
    [$client, $session] = vkClient($accounts) + ['', ''];
    $config = vkConfig($root);
    $entitlement = store($accounts, static function (array $state) use ($accounts, $client, $session, $config): array {
        if (!isset(catalogProducts($state)[VK_CATALOG_ID])) respond(404, ['error' => 'Приложение недоступно в каталоге.']);
        $account = $state['accounts'][$client] ?? null;
        if (!currentClient($account, $session)) respond(401, ['error' => 'Войдите в профиль с действующим кодом доступа.']);
        $certificate = $account['certificate_id'] ?? null;
        if (certificateFolder($accounts, $certificate) === null) {
            respond(403, ['error' => 'Владелец ещё не назначил комплект подписи.']);
        }
        $driveSource = catalogDriveSources($state, $config)[VK_CATALOG_ID] ?? null;
        if ($driveSource === null) respond(503, ['error' => 'Для VK Мессенджера ещё не указан IPA в Google Drive.']);
        return [$certificate, $driveSource, $account['active_session']];
    });
    [$certificate, $driveSource, $session] = $entitlement;
    $sourceId = $driveSource['id'];

    privateFolder($root);
    $lock = fopen($root . '/lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
        respond(429, ['error' => 'Уже идёт подготовка VK Мессенджера. Попробуйте чуть позже.']);
    }
    privateFolder($jobs);
    foreach (glob($jobs . '/*', GLOB_ONLYDIR) ?: [] as $old) {
        if (filemtime($old) + VK_LIFETIME < time()) {
            if (is_file($old . '/binding.json')) unlink($old . '/binding.json');
            removeJob($old);
        }
    }
    if (is_dir($dir)) respond(409, ['error' => 'Задача уже существует.']);
    $last = @filemtime($root . '/last-job');
    if ($last && $last + 30 > time()) respond(429, ['error' => 'Подождите немного перед повторной попыткой.']);
    privateFolder($dir);
    $started = true;
    ignore_user_abort(true);
    set_time_limit(350);
    $sourceToken = bin2hex(random_bytes(32));
    $deliveryToken = bin2hex(random_bytes(32));
    $binding = [
        'client' => $client,
        'certificate' => $certificate,
        'session' => hash('sha256', $session),
        'delivery' => hash('sha256', $deliveryToken),
    ];
    $source = $dir . '/source.ipa';
    $sourceKey = $dir . '/source-key';
    $p12 = $dir . '/cert.p12';
    $profile = $dir . '/profile.mobileprovision';
    $inputs = [$p12, $profile, $source, $sourceKey];
    register_shutdown_function(static function () use ($inputs): void {
        foreach ($inputs as $path) if (is_file($path)) @unlink($path);
    });
    if (file_put_contents($dir . '/binding.json', json_encode($binding, JSON_THROW_ON_ERROR)) === false) {
        throw new RuntimeException('Cannot bind the installation to an account');
    }
    jobState($dir, 'preparing');

    $password = store($accounts, static function (array $state) use ($accounts, $client, $session, $certificate, $p12, $profile): string {
        $account = $state['accounts'][$client] ?? null;
        $folder = certificateFolder($accounts, $certificate);
        if (!currentClient($account, $session) || ($account['certificate_id'] ?? null) !== $certificate || $folder === null) {
            respond(403, ['error' => 'Доступ или комплект подписи изменился. Откройте карточку заново.']);
        }
        $password = file_get_contents($folder . '/password');
        if ($password === false || !copy($folder . '/cert.p12', $p12) || !copy($folder . '/profile.mobileprovision', $profile)) {
            throw new RuntimeException('Cannot read the assigned certificate');
        }
        return $password;
    });
    touch($root . '/last-job');

    if (($config['ipa_id'] ?? null) === $sourceId) {
        driveDownload($sourceId, driveAccessToken($config), $source, VK_IPA_BYTES, 115);
    } else {
        $url = 'https://drive.usercontent.google.com/download?' . http_build_query([
            'id' => $sourceId, 'export' => 'download', 'confirm' => 't',
            'resourcekey' => $driveSource['resource_key'] ?? null,
        ]);
        vkDownload($url, $source, VK_IPA_BYTES, 115);
    }
    $bundleId = profileBundleId($profile, '') ?? profileBundleId($profile, VK_BUNDLE);
    if ($bundleId === null) throw new RuntimeException('Cannot read the provisioning profile bundle identifier');
    if (filesize($source) !== VK_IPA_BYTES || hash_file('sha256', $source) !== VK_IPA_SHA256) {
        throw new RuntimeException('Unexpected VK IPA');
    }
    touch($source);
    if (vkJobProduct($accounts, $binding) === null) respond(403, ['error' => 'Сеанс или комплект подписи изменился.']);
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
    $query = '&job=' . $id . '&token=' . $deliveryToken;
    $ipa = VK_ENDPOINT . '?action=ipa' . $query;
    $product = vkJobProduct($accounts, $binding);
    if ($product === null) throw new RuntimeException('Client access changed during signing');
    if (file_put_contents($dir . '/install.plist', vkManifest($ipa, $bundleId, $version, $product)) === false) {
        throw new RuntimeException('Cannot store manifest');
    }
    $manifest = VK_ENDPOINT . '?action=manifest' . $query;
    $result = ['install_url' => 'itms-services://?action=download-manifest&url=' . rawurlencode($manifest)];
    jobState($dir, 'ready', $result);
    respond(200, ['stage' => 'ready'] + $result);
} catch (Throwable $error) {
    error_log('VK installation: ' . get_class($error) . ': ' . $error->getMessage());
    $message = match (true) {
        $error instanceof FlareFailure => 'Не удалось подписать приложение.',
        $error->getMessage() === 'Drive input download failed' => 'Google Drive не отдал IPA. Проверьте ссылку и доступ к файлу.',
        $error->getMessage() === 'Unexpected VK IPA' => 'В Google Drive указан другой IPA. Нужен VK Мессенджер 1.307 без ipaDuck.',
        default => 'Сервер не смог подготовить установку.',
    };
    if ($started) {
        @unlink($dir . '/signed.ipa');
        @unlink($dir . '/install.plist');
        try {
            jobState($dir, 'error', ['error' => $message]);
        } catch (Throwable) {}
    }
    respond(502, ['error' => $message]);
}
