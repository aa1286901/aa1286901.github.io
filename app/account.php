<?php
declare(strict_types=1);

const SETUP_HASH = '4815e2107e05f1902ef064180ea8730330690a07b79c14a0cf0372ae4380c72a';
const SETUP_EXPIRES = 1796541294;
const RESET_HASH = 'fee7f71d8c7f55765216eebc043d1c14e78beb8cd39269a4a906008997df770a';
const RESET_EXPIRES = 1796465462;
const SITE_ORIGIN = 'https://ahmedov.online';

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
    return array_intersect_key($account, array_flip(['id', 'email', 'plan', 'expires', 'revoked']));
}

function ownerAccount(array $account): array
{
    return publicAccount($account) + ['plan_id' => $account['plan_id'] ?? null];
}

function activeAccount(?array $account): bool
{
    return $account !== null && !$account['revoked'] && $account['expires'] > time();
}

function newCode(): string
{
    $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $code = '';
    foreach (str_split(random_bytes(16)) as $byte) $code .= $alphabet[ord($byte) & 31];
    return $code;
}

function ownerSignedIn(array $state): bool
{
    if ((int) ($_SESSION['owner_until'] ?? 0) <= time() || !is_string($state['owner'])) return false;
    $version = $_SESSION['owner_version'] ?? null;
    return $version === null
        ? empty($state['used_owner_resets'])
        : hash_equals(hash('sha256', $state['owner']), $version);
}

function startAccountSession(string $root, bool $owner): void
{
    privateDirectory($root . '/sessions');
    session_save_path($root . '/sessions');
    session_name($owner ? '__Secure-ahmedov_owner' : '__Secure-ahmedov_account');
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', '2592000');
    session_set_cookie_params([
        'lifetime' => $owner ? 0 : 2592000,
        'path' => '/app/',
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    if (!session_start()) throw new RuntimeException('Session unavailable');
}

function requireFreshSession(): void
{
    if (!session_regenerate_id(true)) throw new RuntimeException('Session rotation failed');
}

$action = $_GET['action'] ?? '';
$reads = ['session', 'admin-state'];
$writes = ['login', 'logout', 'admin-setup', 'admin-reset', 'admin-login', 'admin-logout', 'admin-issue', 'admin-revoke', 'admin-update'];
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method === 'GET' && in_array($action, $reads, true)) {
    $input = [];
} elseif ($method === 'POST' && in_array($action, $writes, true)) {
    if (($_SERVER['HTTP_ORIGIN'] ?? '') !== SITE_ORIGIN || ($_SERVER['HTTP_X_ACCOUNT_REQUEST'] ?? '') !== '1') {
        reply(403, ['error' => 'Откройте страницу на ahmedov.online.']);
    }
    $input = json_decode((string) file_get_contents('php://input', false, null, 0, 4096), true);
    if (!is_array($input)) reply(400, ['error' => 'Некорректный запрос.']);
} else {
    reply(405, ['error' => 'Запрос не поддерживается.']);
}

try {
    $docroot = realpath($_SERVER['DOCUMENT_ROOT'] ?? '');
    if ($docroot === false) throw new RuntimeException('Document root unavailable');
    $root = dirname($docroot) . '/.ahmedov-accounts';
    privateDirectory($root);
    startAccountSession($root, str_starts_with($action, 'admin-'));

    if ($action === 'session') {
        $id = $_SESSION['account_id'] ?? '';
        $account = store($root, static fn(array $state) => $state['accounts'][$id] ?? null);
        reply(200, ['account' => activeAccount($account) ? publicAccount($account) : null]);
    }
    if ($action === 'login') {
        $raw = $input['code'] ?? '';
        $code = is_string($raw) ? strtoupper(preg_replace('/[\s-]+/', '', $raw)) : '';
        if (!preg_match('/\A[A-Z0-9]{16}\z/', $code)) {
            reply(422, ['error' => 'Введите 16 латинских букв или цифр.']);
        }
        $hash = hash('sha256', $code);
        $result = store($root, static function (array &$state) use ($hash): array {
            if (!rateCheck($state, 'code', 10)) return ['limited' => true];
            foreach ($state['accounts'] as $account) {
                if (hash_equals($account['code_hash'], $hash) && activeAccount($account)) return $account;
            }
            return [];
        }, true);
        if ($result['limited'] ?? false) reply(429, ['error' => 'Слишком много попыток. Повторите через несколько минут.']);
        if (!$result) reply(401, ['error' => 'Код не найден или срок доступа истёк.']);
        requireFreshSession();
        $_SESSION['account_id'] = $result['id'];
        reply(200, ['account' => publicAccount($result)]);
    }
    if ($action === 'logout' || $action === 'admin-logout') {
        $_SESSION = [];
        session_destroy();
        setcookie(session_name(), '', [
            'expires' => time() - 3600, 'path' => '/app/', 'secure' => true,
            'httponly' => true, 'samesite' => 'Strict',
        ]);
        reply(200, ['ok' => true]);
    }

    if ($action === 'admin-state') {
        $data = store($root, static function (array $state): array {
            $owner = ownerSignedIn($state);
            return [
                'signed_in' => $owner,
                'initialized' => is_string($state['owner']),
                'accounts' => $owner ? array_map('ownerAccount', array_reverse(array_values($state['accounts']))) : [],
            ];
        });
        reply(200, $data);
    }
    if (in_array($action, ['admin-setup', 'admin-reset', 'admin-login'], true)) {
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
            } elseif (!is_string($state['owner']) || !password_verify($password, $state['owner'])) {
                return 401;
            }
            return hash('sha256', $state['owner']);
        }, true);
        if (is_int($result)) reply($result, ['error' => match ($result) {
            429 => 'Слишком много попыток. Повторите через несколько минут.',
            403 => 'Ссылка недействительна, просрочена или уже использована.',
            default => 'Проверьте пароль администратора.',
        }]);
        requireFreshSession();
        $_SESSION['owner_until'] = time() + 28800;
        $_SESSION['owner_version'] = $result;
        reply(200, ['ok' => true]);
    }
    if (!store($root, 'ownerSignedIn')) reply(401, ['error' => 'Войдите в панель владельца.']);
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
        store($root, static function (array &$state) use ($record): void {
            if (!ownerSignedIn($state)) reply(401, ['error' => 'Войдите в панель владельца.']);
            $state['accounts'][$record['id']] = $record;
        }, true);
        reply(201, ['code' => implode('-', str_split($code, 4)), 'account' => ownerAccount($record)]);
    }
    if ($action === 'admin-revoke') {
        $id = $input['id'] ?? '';
        if (!is_string($id) || !preg_match('/\A[a-f0-9]{32}\z/', $id)) reply(422, []);
        $found = store($root, static function (array &$state) use ($id): bool {
            if (!ownerSignedIn($state)) reply(401, ['error' => 'Войдите в панель владельца.']);
            if (!isset($state['accounts'][$id])) return false;
            $state['accounts'][$id]['revoked'] = true;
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
