<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
header('Content-Type: text/html; charset=utf-8');
$method=$_SERVER['REQUEST_METHOD'];
if($_GET || !in_array($method,['GET','POST'],true) || !empty($_FILES)){http_response_code(400);exit;}
$session=false;
if(function_exists('session_start')){
    session_name('PocketProbe');
    session_set_cookie_params(['lifetime'=>600,'path'=>'/apps/check.php','secure'=>true,'httponly'=>true,'samesite'=>'Strict']);
    $session=session_start();
}
function e($s){return htmlspecialchars($s,ENT_QUOTES,'UTF-8');}
function probe($path,$field){
    if(!function_exists('curl_init'))return false;
    $ch=curl_init('https://appleid.apple.com/'.$path);
    curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>4,CURLOPT_TIMEOUT=>7,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_HTTPHEADER=>['Accept: application/json']]);
    $json=json_decode((string)curl_exec($ch),true);
    if(curl_getinfo($ch,CURLINFO_HTTP_CODE)!==200)return false;
    return $field==='issuer'?($json['issuer']??'')==='https://appleid.apple.com':!empty($json['keys'][0]['kid']);
}
function pocket_fixed_local_probe(array $cmd): bool {
    if (!function_exists('proc_open') || !function_exists('proc_get_status') ||
        !function_exists('proc_terminate') || !function_exists('proc_close') ||
        !is_executable($cmd[0])) {
        return false;
    }
    $process = @proc_open($cmd, [
        0 => ['file', '/dev/null', 'r'],
        1 => ['file', '/dev/null', 'w'],
        2 => ['file', '/dev/null', 'w'],
    ], $pipes, null, ['PATH' => '/usr/local/bin:/usr/bin:/bin', 'GOTOOLCHAIN' => 'local']);
    if (!is_resource($process)) return false;
    $deadline = microtime(true) + 1.0;
    do {
        $state = proc_get_status($process);
        if (!$state['running']) {
            $code = proc_close($process);
            return $state['exitcode'] === 0 || ($state['exitcode'] === -1 && $code === 0);
        }
        usleep(10000);
    } while (microtime(true) < $deadline);
    proc_terminate($process, 9);
    proc_close($process);
    return false;
}
function pocket_runtime_checks(): array {
    $plist = false;
    if (class_exists('DOMDocument')) {
        $doc = new DOMDocument();
        $plist = $doc->loadXML('<plist version="1.0"><dict><key>sample</key><integer>42</integer></dict></plist>', LIBXML_NONET)
            && $doc->getElementsByTagName('integer')->item(0)->textContent === '42';
    }
    $native = pocket_fixed_local_probe(['/usr/bin/true']) || pocket_fixed_local_probe(['/bin/true']);
    $go = false;
    $wasm = false;
    if ($native) {
        foreach (['/usr/bin/go', '/usr/local/go/bin/go', '/usr/local/bin/go'] as $goBinary) {
            if (pocket_fixed_local_probe([$goBinary, 'version'])) { $go = true; break; }
        }
        $test = 'const m=new WebAssembly.Module(Buffer.from("0061736d010000000105016000017f030201000707010372756e00000a06010400412a0b","hex")); if(new WebAssembly.Instance(m).exports.run()!==42) process.exitCode=1;';
        foreach (['/usr/bin/node', '/usr/local/bin/node', '/usr/bin/nodejs'] as $nodeBinary) {
            if (pocket_fixed_local_probe([$nodeBinary, '-e', $test])) { $wasm = true; break; }
        }
    }
    return [
        'Тестовый XML plist в PHP' => $plist,
        'Запуск локального процесса из PHP' => $native,
        'Go CLI на стандартных путях' => $go,
        'Тестовый WebAssembly через серверный Node.js' => $wasm,
    ];
}
$checks=[];
$runtime=[];
if($method==='POST'){
    if(!$session||!isset($_SESSION['token'])||array_keys($_POST)!==['ticket']||!is_string($_POST['ticket'])||!hash_equals($_SESSION['token'],$_POST['ticket'])){http_response_code(403);exit('Обновите страницу и разрешите cookie.');}
    unset($_SESSION['token']);
    $checks['Сессия PHP и cookie']=true;
    $checks['PHP 8.2 или новее']=PHP_VERSION_ID>=80200;
    $checks['Расширение cURL']=function_exists('curl_init');
    $checks['Подпись и проверка OpenSSL']=false;
    try{
        $key=openssl_pkey_new(['private_key_type'=>OPENSSL_KEYTYPE_EC,'curve_name'=>'prime256v1']);
        $checks['Подпись и проверка OpenSSL']=$key && openssl_sign('pocket-test',$sig,$key,OPENSSL_ALGO_SHA256) && openssl_verify('pocket-test',$sig,openssl_pkey_get_details($key)['key'],OPENSSL_ALGO_SHA256)===1;
    }catch(Throwable $err){}
    $checks['Sodium']=function_exists('sodium_crypto_secretbox');
    $checks['SQLite или MySQL']=class_exists('SQLite3')||extension_loaded('mysqli')||extension_loaded('pdo_sqlite')||extension_loaded('pdo_mysql');
    $checks['Архивы ZIP']=class_exists('ZipArchive');
    $sample=bin2hex(random_bytes(16));
    $hash=password_hash($sample,PASSWORD_BCRYPT,['cost'=>10]);
    $checks['Проверка тестового пароля']=password_verify($sample,$hash)&&!password_verify('invalid',$hash);
    unset($sample,$hash);
    if(($_SESSION['at']??0)<time()-60){
        $_SESSION['apple']=[probe('.well-known/openid-configuration','issuer'),probe('auth/keys','keys')];
        $_SESSION['at']=time();
    }
    $checks['Apple · конфигурация входа']=$_SESSION['apple'][0];
    $checks['Apple · публичные ключи']=$_SESSION['apple'][1];
    $runtime=pocket_runtime_checks();
}
$token=bin2hex(random_bytes(24));
if($session){$_SESSION['token']=$token;session_write_close();}
?>
<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1,viewport-fit=cover"><title>Проверка PHP · Pocket</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;background:black;color:#fafafa;max-width:560px;padding:calc(22px + env(safe-area-inset-top)) 18px 48px;font:16px/1.45 -apple-system,BlinkMacSystemFont,Arial,sans-serif}a{color:#8ab9ff;text-decoration:none}h1{font-size:33px;letter-spacing:-1px;margin:26px 0 8px}p{color:#aaaab1;margin:8px 0 20px;font-size:15px}section{border-radius:23px;background:#1c1c1e;padding:16px 18px;margin:18px 0}div{display:flex;align-items:center;justify-content:space-between;font-size:15px;padding:13px 0;gap:14px}div+div{border-top:1px solid #343438}b{color:#6be4ad;white-space:nowrap;font-size:14px}.no{color:#ffc479}strong{font-size:21px}button{width:100%;font:600 16px -apple-system,Arial,sans-serif;border:0;border-radius:28px;background:#fff;color:#111;padding:16px;cursor:pointer}small{display:block;color:#a8a8b1;margin:15px 3px}
</style></head><body>
<a href="./">‹ Pocket Store</a><h1>Проверка PHP</h1>
<p>HandyHost · ahmedov.online</p>
<?php if($checks):?>
<section><strong>Пройдено <?=count(array_filter($checks))?> из <?=count($checks)?></strong>
<?php foreach($checks as $label=>$ok):?><div><?=e($label)?><b class="<?=$ok?'':'no'?>"><?=$ok?'✓ Да':'Нет'?></b></div><?php endforeach;?>
</section>
<section id="runtime-diagnostics"><strong>Проверки среды на сервере</strong>
<?php foreach($runtime as $label=>$ok):?><div><?=e($label)?><b class="<?=$ok?'':'no'?>"><?=$ok?'✓ Да':'Не подтверждено'?></b></div><?php endforeach;?>
</section>
<p>Тестовый модуль WebAssembly возвращает число 42. Проверка не запускает Crumb и не проверяет вход в Apple ID.</p>
<p>Ответы Apple получены по HTTPS, если обе последние проверки отмечены зелёным. Результаты сетевых проверок сохраняются на минуту.</p>
<?php else:?>
<section><strong>Что проверим</strong><p>Сессии, шифрование, работу с архивами и доступ к публичным сервисам Apple.</p>PHP сам создаст одноразовый тестовый пароль и проверит его локально.</section>
<?php endif;?>
<?php if($session):?><form method="post" action="check.php"><input type="hidden" name="ticket" value="<?=e($token)?>"><button><?=$checks?'Проверить ещё раз':'Запустить проверку'?></button></form>
<?php else:?><strong>Не удалось открыть сессию PHP.</strong><?php endif;?>
<small>Apple ID и код 2FA не запрашиваются. Вход в App Store и скачивание IPA этот тест не проверяет.</small>
</body></html>
