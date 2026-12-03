<?php
declare(strict_types=1);

require __DIR__ . '/sign-common.php';

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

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

requireSigningKey();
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
    $link = requestFlareSignature($sourceUrl, $p12, $profile, $password, $bundleId,
        $ipa !== null || ($_POST['remove_all_extensions'] ?? '') === 'true');
    $manifest = 'https://ahmedov.online/app/video-lite-flare-test/build/' . substr($link, 3) . '/install.plist';
    respond(200, [
        'install' => FLARESTORE_ORIGIN . $link,
        'ipa_url' => FLARESTORE_ORIGIN . $link . '/app.ipa',
        'manifest_url' => $manifest,
        'itms_services_url' => 'itms-services://?action=download-manifest&url=' . rawurlencode($manifest),
    ]);
} catch (FlareFailure $error) {
    $status = match ($error->status) { 400, 422 => 422, 429 => 503, default => 502 };
    respond($status, ['error' => 'FlareStore не подтвердил подпись.', 'stage' => $stage,
        'upstream_status' => $error->status, 'curl_errno' => $error->curlError]);
} catch (Throwable) {
    respond(502, ['error' => 'Тестовый сервер не получил ссылку установки. Попробуйте ещё раз.', 'stage' => $stage]);
}
