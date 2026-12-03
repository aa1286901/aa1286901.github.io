<?php
declare(strict_types=1);

ini_set('display_errors', '0');
require __DIR__ . '/artifact-storage.php';

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method === 'POST') {
    $provided = $_SERVER['HTTP_X_VIDEO_LITE_KEY'] ?? '';
    $hash = getenv('AHMEDOV_FLARE_API_KEY_HASH') ?: '3742442374812293ed33beb8b4f97bd420477949090fd0cae7188ea10d3fcf8f';
    if (!is_string($provided) || strlen($provided) > 128 || !hash_equals($hash, hash('sha256', $provided))) {
        http_response_code(403);
        exit;
    }
    $upload = $_FILES['ipa'] ?? [];
    $uploadedFile = $upload['tmp_name'] ?? null;
    if (($upload['error'] ?? null) !== UPLOAD_ERR_OK || !is_string($uploadedFile)
        || !is_uploaded_file($uploadedFile) || filesize($uploadedFile) !== VIDEO_RELEASE_BYTES
        || !hash_equals(VIDEO_RELEASE_SHA256, hash_file('sha256', $uploadedFile))) {
        http_response_code(422);
        exit('IPA did not match the published build.');
    }
    $path = videoArtifactPath(true);
    if ($path === null) {
        http_response_code(500);
        exit('Private artifact storage is unavailable.');
    }
    if (!videoArtifactAvailable($path)) {
        $staged = tempnam(dirname($path), '.upload-');
        if ($staged === false || !move_uploaded_file($uploadedFile, $staged)
            || !chmod($staged, 0600) || !rename($staged, $path)) {
            if ($staged !== false && is_file($staged)) unlink($staged);
            http_response_code(500);
            exit('Could not store the signed IPA.');
        }
    }
    http_response_code(204);
    exit;
}
if ($method !== 'GET' && $method !== 'HEAD') {
    header('Allow: GET, HEAD, POST');
    http_response_code(405);
    exit;
}
$path = videoArtifactPath();
if (!videoArtifactAvailable($path) || !($file = fopen($path, 'rb'))) {
    http_response_code(404);
    exit;
}

$start = 0;
$end = VIDEO_RELEASE_BYTES - 1;
$range = $_SERVER['HTTP_RANGE'] ?? '';
header('Accept-Ranges: bytes');
if ($range !== '') {
    if (!preg_match('/\Abytes=([0-9]{0,20})-([0-9]{0,20})\z/', trim($range), $match)
        || ($match[1] === '' && (int) $match[2] < 1)) {
        header('Content-Range: bytes */' . VIDEO_RELEASE_BYTES);
        http_response_code(416);
        exit;
    }
    if ($match[1] === '') {
        $start = max(0, VIDEO_RELEASE_BYTES - (int) $match[2]);
    } else {
        $start = (int) $match[1];
        if ($match[2] !== '') $end = min($end, (int) $match[2]);
    }
    if ($start > $end) {
        header('Content-Range: bytes */' . VIDEO_RELEASE_BYTES);
        http_response_code(416);
        exit;
    }
    header("Content-Range: bytes $start-$end/" . VIDEO_RELEASE_BYTES);
    http_response_code(206);
}

ini_set('zlib.output_compression', '0');
while (ob_get_level() > 0) {
    if (!ob_end_clean()) break;
}
header('Content-Type: application/octet-stream');
header('Content-Disposition: attachment; filename="VideoLite.ipa"');
header('Content-Length: ' . ($end - $start + 1));
if ($method === 'GET') {
    fseek($file, $start);
    $left = $end - $start + 1;
    while ($left > 0 && !connection_aborted()) {
        $data = fread($file, min($left, 1024 * 1024));
        if ($data === false || $data === '') break;
        echo $data;
        $left -= strlen($data);
    }
}
fclose($file);
