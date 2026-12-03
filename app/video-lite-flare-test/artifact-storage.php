<?php
declare(strict_types=1);

const VIDEO_RELEASE_BYTES = 47498086;
const VIDEO_RELEASE_SHA256 = '5bcd84243547a11421901b104b9791a7246b30552a72feb1257af9d08744c044';
const VIDEO_RELEASE_ORIGIN = 'https://flarestore.app/i/f720b9e7/app.ipa';
const VIDEO_RELEASE_URL = 'https://ahmedov.online/app/video-lite-flare-test/video-lite-f720b9e7.ipa';

function videoArtifactPath(bool $create = false): ?string
{
    $documentRoot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
    if ($documentRoot === false) return null;
    $directory = dirname($documentRoot) . '/.ahmedov-video-lite';
    if ($create && !is_dir($directory) && !@mkdir($directory, 0700) && !is_dir($directory)) {
        return null;
    }
    if (!is_dir($directory) || is_link($directory) || ((int) fileperms($directory) & 077) !== 0) {
        return null;
    }
    return $directory . '/' . VIDEO_RELEASE_SHA256 . '.ipa';
}

function videoArtifactAvailable(?string $path): bool
{
    return $path !== null && is_file($path) && !is_link($path) && filesize($path) === VIDEO_RELEASE_BYTES;
}
