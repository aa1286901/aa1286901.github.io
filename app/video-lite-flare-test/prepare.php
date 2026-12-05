<?php
declare(strict_types=1);

require __DIR__ . '/sign-common.php';
require __DIR__ . '/ipa-stream.php';
require __DIR__ . '/live-common.php';

const LIVE_BASE = 'https://ahmedov.online/app/video-lite-flare-test/';
const INPUT_LIFETIME = 7200;
const JOB_LIFETIME = 3600;

ini_set('display_errors', '0');
umask(0077);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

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
