<?php
declare(strict_types=1);
define('WL',true);
ini_set('display_errors','0');
header('Cache-Control: no-store, private');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; base-uri 'none'; form-action 'self'; object-src 'none'");
if((empty($_SERVER['HTTPS'])||$_SERVER['HTTPS']==='off')&&($_SERVER['SERVER_PORT']??'')!='443'&&PHP_SAPI!=='cli-server'){
    header('Location: https://ahmedov.online/WorkLine/',true,308); exit;
}
require __DIR__.'/core.php';
set_exception_handler(function(Throwable $e){reject('Ошибка сервера. Проверьте конфигурацию, права MariaDB и расширения PHP.',500);});
$file=dirname(rtrim($_SERVER['DOCUMENT_ROOT'],'/')).'/workline-private.php';
$config=is_readable($file)?require $file:[];
$ready=!empty($config['hash'])&&!empty($config['database'])&&!empty($config['user']);
session_name('WORKLINEID');
ini_set('session.use_strict_mode','1');
session_set_cookie_params(['path'=>PHP_SAPI==='cli-server'?'/':'/WorkLine/','secure'=>PHP_SAPI!=='cli-server','httponly'=>true,'samesite'=>'Strict']);
session_start();
if(($_SESSION['until']??0)<time())$_SESSION=[];
$_SESSION['until']=time()+1800;
$csrf=$_SESSION['csrf']??=bin2hex(random_bytes(24));
$post=$_SERVER['REQUEST_METHOD']==='POST';
$action=$_GET['api']??'';
if($post&&!hash_equals($csrf,$_POST['csrf']??$_SERVER['HTTP_X_CSRF']??''))reject('Обновите страницу для входа.',403);
if($post&&isset($_POST['logout'])){
    session_destroy();header('Location: ./',true,303);exit;
}
$error='';
if($ready&&$post&&isset($_POST['password'])){
    $f=fopen(sys_get_temp_dir().'/wl-'.hash('sha256',__DIR__.$_SERVER['REMOTE_ADDR'].$config['hash']),'c+');
    if(!$f||!flock($f,LOCK_EX))reject('Повторите вход позже.',503);
    $tries=array_filter(json_decode(stream_get_contents($f),true)?:[],fn($v)=>$v>time()-600);
    if(count($tries)>=8)reject('Слишком много попыток. Подождите 10 минут.',429);
    if(password_verify($_POST['password'],$config['hash'])){
        session_regenerate_id(true);$_SESSION['owner']=hash('sha256',$config['hash']);unset($_SESSION['csrf']);
        ftruncate($f,0);fclose($f);header('Location: ./',true,303);exit;
    }
    $tries[]=time();rewind($f);ftruncate($f,0);fwrite($f,json_encode(array_values($tries)));fclose($f);
    $error='Неверный пароль';
}
$logged=$ready&&hash_equals(hash('sha256',$config['hash']),$_SESSION['owner']??'');
if($action!==''){
    if(!$logged||!$post)reject('Войдите заново.',401);
    session_write_close();
    route($action,json_decode(file_get_contents('php://input'),true,512,JSON_THROW_ON_ERROR));
}
if($logged){
    // Temporary owner-only startup diagnostics. Never expose exception messages or DSNs.
    $stage='подключение к MariaDB';
    try {
        if(!extension_loaded('pdo_mysql')) reject('WorkLine: в PHP сайта не включён pdo_mysql.',500);
        db();
        $stage='создание таблиц WorkLine';
        schema();
    } catch(Throwable $e){
        $code=$e instanceof PDOException ? (int)($e->errorInfo[1]??0) : 0;
        $reason=match($code){
            1045,1698=>'Сервер отклонил вход. Проверьте пользователя, пароль базы и разрешённый хост.',
            1044=>'У пользователя нет доступа к выбранной базе.',
            1049=>'База не найдена. Проверьте её полное имя с префиксом.',
            1142,1143,1227=>'Недостаточно прав для операции. Проверьте права пользователя на эту базу.',
            2002,2003,2005=>'Нет соединения. Проверьте адрес и порт MariaDB для подключения с сайта.',
            1040,1203=>'Достигнут лимит подключений к базе.',
            1130=>'MariaDB не разрешает подключение с хоста сайта.',
            1064=>'Сервер отклонил синтаксис SQL.',
            default=>'Проверьте настройки PHP и MariaDB на хостинге.'
        };
        reject('WorkLine: '.$stage.' ('.($code ? 'MariaDB '.$code : ($e instanceof PDOException ? 'PDO' : 'PHP')).'). '.$reason,500);
    }
}
if($logged&&isset($_GET['app'])){require __DIR__.'/team.php';exit;}
?>
<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="release" content="__BUILD__"><meta name="csrf" content="<?=$csrf?>">
<link rel="manifest" href="team.webmanifest"><link rel="icon" href="team-wl-32.png"><link rel="apple-touch-icon" href="team-wl-180.png">
<title>WorkLine · Управление</title><link rel="stylesheet" href="portal.css?v=__BUILD__"></head>
<body><main>
<?php if(!$logged):?>
<section class="login"><picture><source media="(prefers-color-scheme:dark)" srcset="brand-dark.svg"><img src="brand-light.svg" alt="WorkLine"></picture>
<h1>Рабочий кабинет</h1>
<?php if(!$ready):?><p>Идёт настройка доступа. Вход пока закрыт.</p>
<?php else:?><form method="post"><input type="hidden" name="csrf" value="<?=$csrf?>"><input type="password" name="password" placeholder="Пароль владельца" autocomplete="current-password" required><p><?=$error?></p><button>Войти</button></form><?php endif?>
</section>
<?php else:?>
<header><picture><source media="(prefers-color-scheme:dark)" srcset="bar-dark.svg"><img width="154" src="bar-light.svg" alt="WorkLine"></picture>
<form method="post"><input type="hidden" name="csrf" value="<?=$csrf?>"><button class="minor" name="logout">Выйти</button></form></header>
<h1>Управление</h1><a href="?app=1" class="card"><strong>Открыть WorkLine →</strong><small>Кабинеты и операции владельца</small></a>
<h2>Импорт из МоегоСклада</h2>
<p>Только чтение источника. Копии сохраняются отдельно от рабочего учёта.</p>
<div class="grid"><button id="check">Проверить связь</button><button id="scan" class="minor">Сканировать всё</button></div>
<p role="status" id="status"></p><div id="counts"></div>
<section class="card"><label>Раздел<select id="type"><?php foreach(types() as $key=>$name):?><option value="<?=$key?>"><?=$name?></option><?php endforeach?></select></label>
<div class="grid"><button id="preview" class="minor">Пример записей</button><button id="fields" class="minor">Поля и статусы</button></div>
<progress id="progress" value="0" max="1"></progress><p id="summary"></p>
<div class="grid"><button id="start">Импортировать</button><button id="stop" class="minor" disabled>Остановить</button></div>
<p>При повторном импорте записи с тем же ID обновляются. Удалённые в источнике записи сохраняются. Позиции документов и файлы по ссылкам отдельно не скачиваются.</p>
<input id="search" type="search" placeholder="Поиск по названию в копии"><button class="minor" id="archive">Открыть копию в MariaDB</button>
<div id="rows"></div><div class="grid" id="pager" hidden><button class="minor" id="prev">Назад</button><button class="minor" id="next">Далее</button></div>
<pre id="result" hidden></pre></section>
<h2>Последние операции</h2><div class="card" id="log"></div>
<script src="portal.js?v=__BUILD__"></script>
<?php endif?></main></body></html>
