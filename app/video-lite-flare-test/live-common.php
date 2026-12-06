<?php
declare(strict_types=1);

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
    foreach (['status.json', 'status.json.tmp', 'signed.ipa', 'install.plist',
        'source.ipa', 'source-key', 'cert.p12', 'profile.mobileprovision'] as $name) {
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

function installationManifest(
    string $ipaUrl,
    string $bundleId,
    string $version,
    string $appTitle = 'Video Lite',
    ?string $displayImage = null,
    ?string $fullSizeImage = null
): string {
    $assets = '';
    foreach (['software-package' => $ipaUrl, 'display-image' => $displayImage, 'full-size-image' => $fullSizeImage] as $kind => $url) {
        if ($url === null) continue;
        $url = htmlspecialchars($url, ENT_XML1 | ENT_QUOTES, 'UTF-8');
        $assets .= "<dict><key>kind</key><string>{$kind}</string><key>url</key><string>{$url}</string></dict>\n";
    }
    $title = htmlspecialchars($appTitle, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    $bundleId = htmlspecialchars($bundleId, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    $version = htmlspecialchars($version, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    return <<<XML
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>items</key><array><dict>
<key>assets</key><array>
{$assets}</array>
<key>metadata</key><dict>
<key>bundle-identifier</key><string>{$bundleId}</string>
<key>bundle-version</key><string>{$version}</string>
<key>kind</key><string>software</string><key>title</key><string>{$title}</string>
</dict></dict></array></dict></plist>
XML;
}

function installationManifestIdentity(string $content): array
{
    $xml = @simplexml_load_string($content, SimpleXMLElement::class, LIBXML_NONET);
    $metadata = $xml === false ? [] : $xml->xpath("/plist/dict/key[text()='items']/following-sibling::array[1]/dict[1]/key[text()='metadata']/following-sibling::dict[1]");
    $dict = $metadata[0] ?? null;
    $bundle = (string) ($dict?->xpath("key[text()='bundle-identifier']/following-sibling::string[1]")[0] ?? '');
    $version = (string) ($dict?->xpath("key[text()='bundle-version']/following-sibling::string[1]")[0] ?? '');
    if (!isBundleId($bundle) || !preg_match('/\A[0-9][A-Za-z0-9.-]{0,63}\z/', $version)) {
        throw new RuntimeException('Unexpected signed metadata');
    }
    return [$bundle, $version];
}

function signedVersion(string $installPath, string $bundleId): string
{
    $temp = tmpfile();
    if ($temp === false) throw new RuntimeException('Temporary file unavailable');
    try {
        downloadFlare($installPath . '/manifest.plist', $temp, 32768);
        [$actualBundle, $version] = installationManifestIdentity(stream_get_contents($temp));
        if ($actualBundle !== $bundleId) throw new RuntimeException('Unexpected signed metadata');
        return $version;
    } finally {
        fclose($temp);
    }
}
