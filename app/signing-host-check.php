<?php
declare(strict_types=1);

header('Cache-Control: no-store');
$token = $_SERVER['HTTP_X_SIGNING_TEST'] ?? '';
if (!hash_equals('4d59644416d0c52fd747507f3d3a780a1f45dff0536705a775bf952ab7bd9200', hash('sha256', $token))) {
    http_response_code(404);
    exit;
}

function canRun(array $command): bool {
    if (!function_exists('proc_open')) return false;
    $process = @proc_open($command, [0 => ['file', '/dev/null', 'r'], 1 => ['file', '/dev/null', 'w'], 2 => ['file', '/dev/null', 'w']], $pipes);
    return is_resource($process) && proc_close($process) === 0;
}

header('Content-Type: application/json; charset=utf-8');
echo json_encode([
    'os' => PHP_OS_FAMILY,
    'arch' => php_uname('m'),
    'php' => PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION,
    'process_functions' => array_values(array_filter(
        ['proc_open', 'exec', 'shell_exec', 'system', 'passthru', 'popen'],
        'function_exists'
    )),
    'run_binary' => canRun(['/bin/true']),
    'zsign_available' => canRun(['/usr/bin/env', 'which', 'zsign']),
    'zip' => extension_loaded('zip'),
    'openssl' => extension_loaded('openssl'),
    'curl' => extension_loaded('curl'),
    'max_execution_time' => ini_get('max_execution_time'),
]);
