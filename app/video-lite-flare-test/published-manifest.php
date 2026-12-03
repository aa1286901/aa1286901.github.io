<?php
declare(strict_types=1);

require __DIR__ . '/artifact-storage.php';

header('Content-Type: text/xml; charset=utf-8');
header('Cache-Control: no-store');
$manifest = file_get_contents(__DIR__ . '/install.plist');
if (videoArtifactAvailable(videoArtifactPath())) {
    $manifest = str_replace(VIDEO_RELEASE_ORIGIN, VIDEO_RELEASE_URL, $manifest);
}
echo $manifest;
