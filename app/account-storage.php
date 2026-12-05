<?php
declare(strict_types=1);

const OWNER_SESSION_SECONDS = 31536000;

function accountRoot(string $documentRoot): string
{
    return dirname($documentRoot) . '/.ahmedov-accounts';
}

function privateDirectory(string $path): void
{
    if ((!is_dir($path) && !@mkdir($path, 0700, true) && !is_dir($path))
        || is_link($path) || ((int) fileperms($path) & 077) !== 0) {
        throw new RuntimeException('Private directory unavailable');
    }
}

function store(string $root, callable $operation, bool $write = false): mixed
{
    $lock = fopen($root . '/lock', 'c');
    if (!$lock || !flock($lock, $write ? LOCK_EX : LOCK_SH)) throw new RuntimeException('Database unavailable');
    try {
        $path = $root . '/accounts.json';
        if (is_file($path)) {
            $state = json_decode((string) file_get_contents($path), true, 32, JSON_THROW_ON_ERROR);
            if (!is_array($state)) throw new RuntimeException('Invalid account database');
        } else {
            $state = ['owner' => null, 'accounts' => [], 'attempts' => []];
        }
        $result = $operation($state);
        if ($write) {
            $temporary = $path . '.next';
            if (file_put_contents($temporary, json_encode($state, JSON_THROW_ON_ERROR)) === false
                || !rename($temporary, $path)) throw new RuntimeException('Database write failed');
        }
        return $result;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function activeAccount(?array $account): bool
{
    return $account !== null && !$account['revoked'] && $account['expires'] > time();
}

function startAccountSession(string $root, bool $owner): void
{
    $directory = $root . ($owner ? '/owner-sessions' : '/sessions');
    privateDirectory($directory);
    session_save_path($directory);
    session_name($owner ? '__Secure-ahmedov_owner' : '__Secure-ahmedov_account');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', (string) ($owner ? OWNER_SESSION_SECONDS : 2592000));
    session_set_cookie_params([
        'lifetime' => $owner ? OWNER_SESSION_SECONDS : 2592000,
        'path' => '/app/',
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    if (!session_start()) throw new RuntimeException('Session unavailable');
}

function currentClient(?array $account, string $session): bool
{
    return activeAccount($account) && isset($account['active_session'])
        && hash_equals($account['active_session'], $session);
}

function certificateFolder(string $root, mixed $id): ?string
{
    if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)) return null;
    $folder = $root . '/certificates/' . $id;
    foreach (['cert.p12', 'profile.mobileprovision', 'password'] as $name) {
        $path = $folder . '/' . $name;
        if (!is_file($path) || is_link($path) || !is_readable($path) || (fileperms($path) & 077) !== 0) return null;
    }
    return $folder;
}

function removeCertificateFolder(string $folder): void
{
    foreach (['cert.p12', 'profile.mobileprovision', 'password'] as $name) {
        if (is_file($folder . '/' . $name)) @unlink($folder . '/' . $name);
    }
    @rmdir($folder);
}

function saveCertificate(string $root, string $id, array $files, string $password): string
{
    $parent = $root . '/certificates';
    privateDirectory($parent);
    $folder = $parent . '/' . $id;
    privateDirectory($folder);
    try {
        foreach ($files as $name => $upload) {
            $file = $folder . '/' . $name;
            if (!move_uploaded_file($upload, $file) || !chmod($file, 0600)) {
                throw new RuntimeException('Unable to store certificate');
            }
        }
        if (file_put_contents($folder . '/password', $password) !== strlen($password)) {
            throw new RuntimeException('Unable to store certificate password');
        }
        return $folder;
    } catch (Throwable $error) {
        removeCertificateFolder($folder);
        throw $error;
    }
}

function validDriveId(mixed $id): bool
{
    return is_string($id) && preg_match('/\A[A-Za-z0-9_-]{12,128}\z/', $id) === 1;
}

function driveIdFromLink(string $value): ?string
{
    if (validDriveId($value)) return $value;
    $url = parse_url($value);
    if (($url['scheme'] ?? '') !== 'https' || isset($url['user']) || isset($url['pass'])
        || ($url['port'] ?? 443) !== 443
        || !in_array($url['host'] ?? '', ['drive.google.com', 'drive.usercontent.google.com'], true)) return null;
    if (preg_match('~^/file/d/([A-Za-z0-9_-]{12,128})(?:/|$)~', $url['path'] ?? '', $match)) return $match[1];
    if (!in_array($url['path'] ?? '', ['/open', '/uc', '/download'], true)) return null;
    parse_str($url['query'] ?? '', $query);
    return validDriveId($query['id'] ?? null) ? $query['id'] : null;
}


function vkConfig(string $root): ?array
{
    $keys = ['client_id', 'client_secret', 'refresh_token', 'ipa_id'];
    $file = $root . '/drive-config.json';
    if (!is_file($file) || is_link($file) || ((int) fileperms($file) & 077) !== 0) return null;
    $config = json_decode((string) file_get_contents($file), true);
    foreach ($keys as $key) {
        if (!is_string($config[$key] ?? null) || $config[$key] === '') return null;
    }
    if (!validDriveId($config['ipa_id'])) return null;
    return $config;
}

const ACCOUNT_VK_APP_ID = '1441659687';

function accountVkDriveId(array $state, ?array $config): ?string
{
    $sources = $state['ipa_sources'] ?? [];
    // An explicit removal must not revive the legacy server default.
    $id = array_key_exists(ACCOUNT_VK_APP_ID, $sources)
        ? $sources[ACCOUNT_VK_APP_ID]
        : ($state['vk_drive_id'] ?? $config['ipa_id'] ?? null);
    return validDriveId($id) ? $id : null;
}

function accountIpaSources(array $state, string $docroot): object
{
    $sources = array_filter($state['ipa_sources'] ?? [], 'validDriveId');
    $vk = accountVkDriveId($state, vkConfig(dirname($docroot) . '/.ahmedov-vk-install'));
    if ($vk !== null) $sources[ACCOUNT_VK_APP_ID] = $vk;
    return (object) $sources;
}

function setAccountIpaSource(array &$state, string $appId, ?string $driveId): void
{
    if ($driveId !== null || $appId === ACCOUNT_VK_APP_ID) {
        $state['ipa_sources'][$appId] = $driveId;
    } else {
        unset($state['ipa_sources'][$appId]);
    }
    if ($appId === ACCOUNT_VK_APP_ID) {
        if ($driveId === null) unset($state['vk_drive_id']);
        else $state['vk_drive_id'] = $driveId;
    }
}
