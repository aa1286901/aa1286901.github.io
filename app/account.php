<?php
declare(strict_types=1);

const SETUP_HASH = '4815e2107e05f1902ef064180ea8730330690a07b79c14a0cf0372ae4380c72a';
const SETUP_EXPIRES = 1796541294;
const RESET_HASH = 'fee7f71d8c7f55765216eebc043d1c14e78beb8cd39269a4a906008997df770a';
const RESET_EXPIRES = 1796465462;
const SITE_ORIGIN = 'https://ahmedov.online';
require_once __DIR__ . '/account-storage.php';
require_once __DIR__ . '/catalog-storage.php';

ini_set('display_errors', '0');
umask(0077);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');

function reply(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function availablePlans(): array
{
    $catalog = json_decode((string) file_get_contents(__DIR__ . '/plans.json'), true, 16, JSON_THROW_ON_ERROR);
    return array_column($catalog['plans'], null, 'id');
}

function rateCheck(array &$state, string $purpose, int $limit): bool
{
    $now = time();
    foreach ($state['attempts'] as $key => $attempt) {
        if ($attempt['until'] <= $now) unset($state['attempts'][$key]);
    }
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $key = hash('sha256', $purpose . ':' . $ip);
    $attempt = $state['attempts'][$key] ?? ['count' => 0, 'until' => $now + 600];
    if ($attempt['count'] >= $limit) return false;
    $attempt['count']++;
    $state['attempts'][$key] = $attempt;
    return true;
}

function publicAccount(array $account): array
{
    return array_intersect_key($account, array_flip(['id', 'email', 'plan', 'expires', 'revoked']))
        + ['has_certificate' => isset($account['certificate_id'])];
}

function ownerAccount(array $account): array
{
    return publicAccount($account) + [
        'plan_id' => $account['plan_id'] ?? null,
        'certificate_id' => $account['certificate_id'] ?? null,
    ];
}

function newCode(): string
{
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $code = '';
    foreach (str_split(random_bytes(16)) as $byte) $code .= $alphabet[ord($byte) & 31];
    return $code;
}

function normalizedCode(mixed $value): string
{
    return is_string($value) ? strtoupper(preg_replace('/[\s-]+/', '', $value)) : '';
}

function codeLabel(string $code): string
{
    return implode('-', str_split($code, 4));
}

function codeKey(string $root, bool $create): string
{
    $path = $root . '/customer-code-key';
    if ($create && !is_file($path)) {
        $temporary = $path . '.next';
        if (file_put_contents($temporary, random_bytes(32)) !== 32 || !rename($temporary, $path)) {
            throw new RuntimeException('Could not save the code key');
        }
    }
    $key = file_get_contents($path);
    if ($key === false || strlen($key) !== 32) throw new RuntimeException('Invalid code key');
    return $key;
}

function sealCode(string $root, string $id, string $code): string
{
    $nonce = random_bytes(12);
    $payload = openssl_encrypt($code, 'aes-256-gcm', codeKey($root, true), OPENSSL_RAW_DATA, $nonce, $tag, $id);
    if ($payload === false) throw new RuntimeException('Could not encrypt the code');
    return base64_encode($nonce . $tag . $payload);
}

function unsealCode(string $root, string $id, string $value): string
{
    $data = base64_decode($value, true);
    if ($data === false || strlen($data) !== 44) throw new RuntimeException('Invalid encrypted code');
    $code = openssl_decrypt(substr($data, 28), 'aes-256-gcm', codeKey($root, false), OPENSSL_RAW_DATA,
        substr($data, 0, 12), substr($data, 12, 16), $id);
    if ($code === false) throw new RuntimeException('Could not decrypt the code');
    return codeLabel($code);
}

function ownerSignedIn(array $state): bool
{
    if ((int) ($_SESSION['owner_until'] ?? 0) <= time() || !is_string($state['owner'])) return false;
    $version = $_SESSION['owner_version'] ?? null;
    return $version === null
        ? empty($state['used_owner_resets'])
        : hash_equals(hash('sha256', $state['owner']), $version);
}

function requireFreshSession(): void
{
    if (!session_regenerate_id(true)) throw new RuntimeException('Session rotation failed');
}

function establishOwnerSession(string $version): void
{
    requireFreshSession();
    $_SESSION = [
        'owner_until' => time() + OWNER_SESSION_SECONDS,
        'owner_version' => $version,
        'owner_token' => bin2hex(random_bytes(32)),
    ];
}

$action = $_GET['action'] ?? '';
$reads = ['session', 'admin-state'];
$publicOwnerActions = ['admin-setup', 'admin-reset', 'admin-login'];
$ownerActions = ['admin-logout', 'admin-issue', 'admin-revoke', 'admin-update', 'admin-code', 'admin-rotate-code',
    'admin-set-owner-code', 'admin-certificate', 'admin-remove-certificate', 'admin-catalog-source',
    'admin-catalog-list', 'admin-catalog-save', 'admin-catalog-delete'];
$writes = array_merge(['login', 'logout'], $publicOwnerActions, $ownerActions);
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method === 'GET' && in_array($action, $reads, true)) {
    $input = [];
} elseif ($method === 'POST' && in_array($action, $writes, true)) {
    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== SITE_ORIGIN || ($_SERVER['HTTP_X_ACCOUNT_REQUEST'] ?? '') !== '1') {
        reply(403, ['error' => 'Откройте страницу на ahmedov.online.']);
    }
    $input = $action === 'admin-certificate' ? $_POST :
        json_decode((string) file_get_contents('php://input', false, null, 0, $action === 'admin-catalog-save' ? 100000 : 4096), true);
    if (!is_array($input)) reply(400, ['error' => 'Некорректный запрос.']);
} else {
    reply(405, ['error' => 'Запрос не поддерживается.']);
}

try {
    $docroot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
    if ($docroot === false) throw new RuntimeException('Document root unavailable');
    $root = accountRoot($docroot);
    privateDirectory($root);
    startAccountSession($root, str_starts_with($action, 'admin-'));
    if (in_array($action, $ownerActions, true)) {
        if (!store($root, 'ownerSignedIn')) reply(401, ['error' => 'Войдите в панель владельца.']);
        $token = $_SERVER['HTTP_X_OWNER_TOKEN'] ?? '';
        if (!isset($_SESSION['owner_token']) || !hash_equals($_SESSION['owner_token'], $token)) {
            reply(403, ['error' => 'Обновите страницу панели владельца.']);
        }
    }

    if ($action === 'session') {
        $id = $_SESSION['account_id'] ?? '';
        $account = store($root, static fn(array $state) => $state['accounts'][$id] ?? null);
        $active = currentClient($account, $_SESSION['client_session'] ?? '');
        reply(200, ['account' => $active ? publicAccount($account) : null, 'ended' => $id !== '' && !$active]);
    }
    if ($action === 'login') {
        $code = normalizedCode($input['code'] ?? '');
        if (!preg_match('/\A[A-Z0-9]{16}\z/', $code)) {
            reply(422, ['error' => 'Введите 16 латинских букв или цифр.']);
        }
        $hash = hash('sha256', $code);
        $session = bin2hex(random_bytes(32));
        $result = store($root, static function (array &$state) use ($hash, $session): array {
            if (!rateCheck($state, 'code', 10)) return ['limited' => true];
            foreach ($state['accounts'] as $account) {
                if (hash_equals($account['code_hash'], $hash) && activeAccount($account)) {
                    $state['accounts'][$account['id']]['active_session'] = $session;
                    return $account;
                }
            }
            return [];
        }, true);
        if ($result['limited'] ?? false) reply(429, ['error' => 'Слишком много попыток. Повторите через несколько минут.']);
        if (!$result) reply(401, ['error' => 'Код не найден или срок доступа истёк.']);
        requireFreshSession();
        $_SESSION['account_id'] = $result['id'];
        $_SESSION['client_session'] = $session;
        reply(200, ['account' => publicAccount($result)]);
    }
    if ($action === 'logout' || $action === 'admin-logout') {
        if ($action === 'logout' && isset($_SESSION['account_id'], $_SESSION['client_session'])) {
            store($root, static function (array &$state): void {
                $id = $_SESSION['account_id'];
                if (($state['accounts'][$id]['active_session'] ?? null) === $_SESSION['client_session']) {
                    unset($state['accounts'][$id]['active_session']);
                }
            }, true);
        }
        $_SESSION = [];
        session_destroy();
        setcookie(session_name(), '', [
            'expires' => time() - 3600, 'path' => '/app/', 'secure' => true,
            'httponly' => true, 'samesite' => 'Strict',
        ]);
        reply(200, ['ok' => true]);
    }

    if ($action === 'admin-state') {
        $data = store($root, static function (array $state) use ($docroot): array {
            $owner = ownerSignedIn($state);
            return [
                'signed_in' => $owner,
                'initialized' => is_string($state['owner']),
                'code_enabled' => !empty($state['owner_code']),
                'owner_token' => $owner ? $_SESSION['owner_token'] ?? null : null,
                'catalog_sources' => $owner ? (object) catalogDriveSources($state, vkConfig(dirname($docroot) . '/.ahmedov-vk-install')) : null,
                'accounts' => $owner ? array_map('ownerAccount', array_reverse(array_values($state['accounts']))) : [],
            ];
        });
        reply(200, $data);
    }
    if (in_array($action, $publicOwnerActions, true)) {
        $password = $input['password'] ?? '';
        if (!is_string($password) || strlen($password) < 12 || strlen($password) > 72) {
            reply(422, ['error' => 'Пароль должен содержать от 12 до 72 байт.']);
        }
        $token = $input['token'] ?? '';
        $result = store($root, static function (array &$state) use ($password, $token, $action): int|string {
            if (!rateCheck($state, 'owner', 6)) return 429;
            if ($action === 'admin-setup') {
                if ($state['owner'] !== null || time() >= SETUP_EXPIRES || !is_string($token)
                    || strlen($token) !== 64 || !hash_equals(SETUP_HASH, hash('sha256', $token))) return 403;
                $state['owner'] = password_hash($password, PASSWORD_DEFAULT);
            } elseif ($action === 'admin-reset') {
                if (!is_string($state['owner']) || time() >= RESET_EXPIRES || !is_string($token)
                    || strlen($token) !== 64 || !hash_equals(RESET_HASH, hash('sha256', $token))
                    || isset($state['used_owner_resets'][RESET_HASH])) return 403;
                $state['owner'] = password_hash($password, PASSWORD_DEFAULT);
                $state['used_owner_resets'][RESET_HASH] = true;
                unset($state['owner_code']);
            } else {
                $credential = !empty($state['owner_code']) ? normalizedCode($password) : $password;
                if (!is_string($state['owner']) || !password_verify($credential, $state['owner'])) return 401;
            }
            return hash('sha256', $state['owner']);
        }, true);
        if (is_int($result)) reply($result, ['error' => match ($result) {
            429 => 'Слишком много попыток. Повторите через несколько минут.',
            403 => 'Ссылка недействительна, просрочена или уже использована.',
            default => 'Проверьте пароль администратора.',
        }]);
        establishOwnerSession($result);
        reply(200, ['ok' => true]);
    }
    if ($action === 'admin-set-owner-code') {
        $code = newCode();
        $version = store($root, static function (array &$state) use ($code): string {
            if (!ownerSignedIn($state)) reply(401, ['error' => 'Войдите в панель владельца.']);
            $state['owner'] = password_hash($code, PASSWORD_DEFAULT);
            $state['owner_code'] = true;
            return hash('sha256', $state['owner']);
        }, true);
        establishOwnerSession($version);
        reply(200, ['code' => codeLabel($code), 'owner_token' => $_SESSION['owner_token']]);
    }
    if ($action === 'admin-catalog-list') {
        $products = store($root, static function (array $state): array {
            if (!ownerSignedIn($state)) reply(401, ['error' => 'Войдите в панель владельца.']);
            $screenshots = json_decode((string) file_get_contents(__DIR__ . '/screenshots.json'), true, 32, JSON_THROW_ON_ERROR);
            return array_values(array_map(static fn(array $product): array => $product + [
                'visible' => true,
                'revision' => catalogRevision($product),
                'screenshots' => $screenshots[$product['id']] ?? [],
            ], catalogProducts($state, true)));
        });
        reply(200, ['products' => $products]);
    }
    if ($action === 'admin-catalog-save' || $action === 'admin-catalog-delete') {
        $create = ($input['create'] ?? false) === true && $action === 'admin-catalog-save';
        $delete = $action === 'admin-catalog-delete';
        $id = $input['id'] ?? '';
        $revision = $input['revision'] ?? '';
        if (!is_string($id) || ($id === '' ? !$create : !preg_match('/\A[0-9]{1,20}\z/', $id))
            || !is_string($revision)) reply(422, ['error' => 'Проверьте ID карточки.']);
        try {
            $product = $delete ? null : editedProduct($input);
        } catch (InvalidArgumentException $error) {
            reply(422, ['error' => $error->getMessage()]);
        }
        $saved = store($root, static function (array &$state) use ($create, $delete, $id, $revision, $product): ?array {
            if (!ownerSignedIn($state)) reply(401, ['error' => 'Войдите в панель владельца.']);
            $products = catalogProducts($state, true);
            if ($create) {
                if ($id === '') {
                    do {
                        $id = '9' . random_int(1000000000, 9999999999);
                    } while (isset($products[$id]) || array_key_exists($id, $state['catalog_edits'] ?? []));
                } elseif (isset($products[$id]) || array_key_exists($id, $state['catalog_edits'] ?? [])) {
                    reply(409, ['error' => 'Этот ID уже использовался.']);
                }
            } elseif (!isset($products[$id]) || !hash_equals(catalogRevision($products[$id]), $revision)) {
                reply(409, ['error' => 'Карточка изменилась. Откройте её заново.']);
            }
            if ($delete) {
                $state['catalog_edits'][$id] = null;
                if ($id === VK_CATALOG_ID) $state['catalog_ipa_sources'][$id] = null;
                else unset($state['catalog_ipa_sources'][$id]);
                return null;
            }
            $record = ['id' => $id] + $product;
            $state['catalog_edits'][$id] = $record;
            return $record + ['revision' => catalogRevision($record)];
        }, true);
        reply(200, ['product' => $saved]);
    }
    if ($action === 'admin-catalog-source') {
        $id = $input['id'] ?? '';
        $value = $input['source'] ?? null;
        if (!array_key_exists('source', $input) || !is_string($id) || !preg_match('/\A[0-9]{1,20}\z/', $id)) {
            reply(422, ['error' => 'Выберите приложение из каталога.']);
        }
        $source = is_string($value) && strlen($value) <= 2048 ? driveSourceFromLink(trim($value)) : null;
        if ($value !== null && $source === null) reply(422, ['error' => 'Укажите ссылку на файл Google Drive или его ID.']);
        store($root, static function (array &$state) use ($id, $source): void {
            if (!ownerSignedIn($state)) reply(401, ['error' => 'Войдите в панель владельца.']);
            if (!isset(catalogProducts($state, true)[$id])) reply(404, ['error' => 'Приложение не найдено в каталоге.']);
            if ($source !== null || $id === VK_CATALOG_ID) {
                $state['catalog_ipa_sources'][$id] = $source;
            } else {
                unset($state['catalog_ipa_sources'][$id]);
            }
        }, true);
        reply(200, ['source' => $source]);
    }
    if ($action === 'admin-certificate' || $action === 'admin-remove-certificate') {
        $id = $input['id'] ?? '';
        if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)) {
            reply(422, ['error' => 'Выберите клиента и файлы сертификата. Максимум 1 МБ на файл.']);
        }
        $certificateId = null;
        $uploads = [];
        $password = '';
        if ($action === 'admin-certificate') {
            $password = $input['password'] ?? null;
            if (!is_string($password) || strlen($password) > 1024 || str_contains($password, "\0")) {
                reply(422, ['error' => 'Проверьте пароль P12.']);
            }
            foreach (['p12' => 'cert.p12', 'profile' => 'profile.mobileprovision'] as $field => $name) {
                $file = $_FILES[$field] ?? [];
                if (($file['error'] ?? null) !== UPLOAD_ERR_OK || !is_string($file['tmp_name'] ?? null)
                    || !is_uploaded_file($file['tmp_name']) || $file['size'] < 1 || $file['size'] > 1048576) {
                    reply(422, ['error' => 'Загрузите P12 и Mobile Provision. Максимум 1 МБ на файл.']);
                }
                $uploads[$name] = $file['tmp_name'];
            }
            if (!@openssl_pkcs12_read((string) file_get_contents($uploads['cert.p12']), $parts, $password)
                || empty($parts['pkey']) || empty($parts['cert'])) {
                reply(422, ['error' => 'P12 не открывается с этим паролем или в нём нет закрытого ключа.']);
            }
            unset($parts);
            if (!@openssl_cms_verify($uploads['profile.mobileprovision'], OPENSSL_CMS_NOVERIFY | OPENSSL_CMS_BINARY,
                null, [], null, null, null, null, OPENSSL_ENCODING_DER)) {
                reply(422, ['error' => 'Не удалось прочитать файл Mobile Provision.']);
            }
            $certificateId = bin2hex(random_bytes(16));
        }
        $created = null;
        try {
            [$account, $old] = store($root, static function (array &$state) use (
                $root, $id, $certificateId, $uploads, $password, &$created
            ): array {
                if (!ownerSignedIn($state)) reply(401, ['error' => 'Войдите в панель владельца.']);
                if (!isset($state['accounts'][$id])) reply(404, ['error' => 'Пользователь не найден.']);
                $account = &$state['accounts'][$id];
                $old = certificateFolder($root, $account['certificate_id'] ?? null);
                if ($certificateId === null) {
                    unset($account['certificate_id']);
                } else {
                    $created = saveCertificate($root, $certificateId, $uploads, $password);
                    $account['certificate_id'] = $certificateId;
                }
                return [ownerAccount($account), $old];
            }, true);
        } catch (Throwable $error) {
            if ($created !== null) removeCertificateFolder($created);
            throw $error;
        }
        if ($old !== null) removeCertificateFolder($old);
        reply(200, ['account' => $account]);
    }
    if ($action === 'admin-issue') {
        $email = is_string($input['email'] ?? null) ? trim($input['email']) : '';
        $planId = $input['plan'] ?? '';
        $plans = availablePlans();
        if (strlen($email) > 254 || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || !is_string($planId) || !isset($plans[$planId])) {
            reply(422, ['error' => 'Укажите почту клиента и тариф.']);
        }
        $plan = $plans[$planId];
        $code = newCode();
        $record = [
            'id' => bin2hex(random_bytes(16)),
            'email' => $email,
            'plan' => (string) $plan['title'],
            'plan_id' => $planId,
            'expires' => time() + (int) $plan['days'] * 86400,
            'revoked' => false,
            'code_hash' => hash('sha256', $code),
        ];
        store($root, static function (array &$state) use ($root, $record, $code): void {
            if (!ownerSignedIn($state)) reply(401, ['error' => 'Войдите в панель владельца.']);
            $state['accounts'][$record['id']] = $record + ['encrypted_code' => sealCode($root, $record['id'], $code)];
        }, true);
        reply(201, ['code' => codeLabel($code), 'account' => ownerAccount($record)]);
    }
    if ($action === 'admin-code' || $action === 'admin-rotate-code') {
        $id = $input['id'] ?? '';
        if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)) reply(422, []);
        $rotate = $action === 'admin-rotate-code';
        $code = store($root, static function (array &$state) use ($root, $id, $rotate): ?string {
            if (!ownerSignedIn($state)) reply(401, ['error' => 'Войдите в панель владельца.']);
            if (!isset($state['accounts'][$id])) reply(404, ['error' => 'Пользователь не найден.']);
            $account = &$state['accounts'][$id];
            if (!$rotate) {
                return isset($account['encrypted_code']) ? unsealCode($root, $id, $account['encrypted_code']) : null;
            }
            $code = newCode();
            $account['code_hash'] = hash('sha256', $code);
            $account['encrypted_code'] = sealCode($root, $id, $code);
            unset($account['active_session']);
            return codeLabel($code);
        }, $rotate);
        reply(200, ['code' => $code]);
    }
    if ($action === 'admin-revoke') {
        $id = $input['id'] ?? '';
        if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)) reply(422, []);
        $found = store($root, static function (array &$state) use ($id): bool {
            if (!ownerSignedIn($state)) reply(401, ['error' => 'Войдите в панель владельца.']);
            if (!isset($state['accounts'][$id])) return false;
            $state['accounts'][$id]['revoked'] = true;
            unset($state['accounts'][$id]['active_session']);
            return true;
        }, true);
        reply($found ? 200 : 404, ['ok' => $found]);
    }
    if ($action === 'admin-update') {
        $id = $input['id'] ?? '';
        $enabled = $input['enabled'] ?? null;
        $extend = $input['extend'] ?? null;
        $planId = $input['plan'] ?? '';
        $expectedExpiry = $input['expires'] ?? null;
        $plans = availablePlans();
        if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)
            || !is_bool($enabled) || !is_bool($extend) || !is_int($expectedExpiry)
            || !is_string($planId) || ($planId !== '' && !isset($plans[$planId]))
            || ($extend && $planId === '')) {
            reply(422, ['error' => 'Проверьте параметры доступа.']);
        }
        $plan = $plans[$planId] ?? null;
        $result = store($root, static function (array &$state) use ($id, $enabled, $extend, $plan, $expectedExpiry): array {
            if (!ownerSignedIn($state)) return [401, ['error' => 'Войдите в панель владельца.']];
            if (!isset($state['accounts'][$id])) return [404, ['error' => 'Пользователь не найден.']];
            $account = $state['accounts'][$id];
            if ($account['expires'] !== $expectedExpiry) {
                return [409, ['error' => 'Срок уже изменился. Откройте настройки доступа снова.']];
            }
            $now = time();
            if ($enabled && !$extend && $account['expires'] <= $now) {
                return [422, ['error' => 'Чтобы открыть доступ, продлите срок тарифа.']];
            }
            if ($plan !== null) {
                $account['plan'] = (string) $plan['title'];
                $account['plan_id'] = (string) $plan['id'];
                if ($extend) $account['expires'] = max($now, $account['expires']) + (int) $plan['days'] * 86400;
            }
            $account['revoked'] = !$enabled;
            if (!$enabled) unset($account['active_session']);
            $state['accounts'][$id] = $account;
            return [200, ['account' => ownerAccount($account)]];
        }, true);
        reply(...$result);
    }
} catch (Throwable $error) {
    error_log('ahmedov account: ' . get_class($error));
    reply(503, ['error' => 'Личный кабинет временно недоступен.']);
}

reply(405, []);
