<?php
declare(strict_types=1);
if(!defined('WL')){http_response_code(404);exit;}
ini_set('display_errors','0');
header('Cache-Control: no-store, private');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header("Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://tile.openstreetmap.org; base-uri 'none'; form-action 'self'; object-src 'none'");
if((empty($_SERVER['HTTPS'])||$_SERVER['HTTPS']==='off')&&($_SERVER['SERVER_PORT']??'')!='443'&&PHP_SAPI!=='cli-server'){
    header('Location: https://ahmedov.online/workline/',true,308); exit;
}
function reject(string $message,int $status=400): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error'=>$message],JSON_UNESCAPED_UNICODE); exit;
}
function jsonOut(mixed $value): never {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($value,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);exit;
}
set_exception_handler(function(Throwable $e){reject('Ошибка сервера. Проверьте конфигурацию, права MariaDB и расширения PHP.',500);});
require __DIR__.'/database.php';
require __DIR__.'/scope.php';
require __DIR__.'/operations.php';
require __DIR__.'/counterparties.php';
require __DIR__.'/session.php';
