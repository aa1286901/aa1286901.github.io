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

require __DIR__ . '/ipa-stream.php';
streamVideoIpa($file, VIDEO_RELEASE_BYTES, $method);
