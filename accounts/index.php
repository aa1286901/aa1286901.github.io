<?php
declare(strict_types=1);
define('WL',true);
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
function db(): PDO {
    global $config;
    static $db;
    if(isset($db)) return $db;
    $db=new PDO('mysql:host='.$config['host'].';dbname='.$config['database'].';charset=utf8mb4',$config['user'],$config['password'],[
        PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false
    ]);
    return $db;
}
function query(string $sql,array $params=[]): PDOStatement {
    $q=db()->prepare($sql);$q->execute($params);return $q;
}
set_exception_handler(function(Throwable $e){reject('Ошибка сервера. Проверьте конфигурацию, права MariaDB и расширения PHP.',500);});
$file=dirname(rtrim($_SERVER['DOCUMENT_ROOT'],'/')).'/workline-private.php';
$config=is_readable($file)?require $file:[];
$ready=!empty($config['hash'])&&!empty($config['database'])&&!empty($config['user']);
const LOGIN_COOKIE='WLDEVICE';
const LIFE=180*86400;
function deviceCookie(string $token):void{
 setcookie(LOGIN_COOKIE,$token,['expires'=>$token?time()+LIFE:1,'path'=>PHP_SAPI==='cli-server'?'/':'/workline/','secure'=>PHP_SAPI!=='cli-server','httponly'=>true,'samesite'=>'Strict']);
}
$post=$_SERVER['REQUEST_METHOD']==='POST';
$action=$_GET['api']??'';
require __DIR__.'/scope.php';
require __DIR__.'/operations.php';
if(!$ready)reject('Нет настроек базы данных.',503);
db()->exec("CREATE TABLE IF NOT EXISTS wla_users (
 rep INT PRIMARY KEY, label VARCHAR(80) NOT NULL, pin CHAR(64) UNIQUE, verifier VARCHAR(255),
 enabled TINYINT NOT NULL DEFAULT 0, rev INT NOT NULL DEFAULT 1) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
db()->exec("CREATE TABLE IF NOT EXISTS wla_workspace (id INT PRIMARY KEY, version BIGINT NOT NULL DEFAULT 0, body LONGTEXT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
query("INSERT IGNORE INTO wla_users(rep,label) VALUES(0,'Владелец')");
query("INSERT IGNORE INTO wla_workspace(id) VALUES(1)");
function pinKey($code){
 global $config;
 return hash_hmac('sha256','workline-code:'.$code,$config['hash']);
}
function pinValue($raw){
 $code=str_replace(' ','',(string)$raw);
 return preg_match('/^[0-9]{9}$/D',$code)?$code:'';
}
function assignPin($id,$name,$code){
 if(!$code)reject('Нужно ровно 9 цифр.');
 $key=pinKey($code);
 if(query('SELECT rep FROM wla_users WHERE pin=? AND rep<>?',[$key,$id])->fetchColumn()!==false)reject('Этот код недоступен. Выберите другой.');
 query('INSERT IGNORE INTO wla_users(rep,label) VALUES(?,?)',[$id,$name]);
 query('UPDATE wla_users SET label=?,pin=?,verifier=?,enabled=1,rev=rev+1 WHERE rep=?',[$name,$key,password_hash($code,PASSWORD_DEFAULT),$id]);
}
db()->exec("CREATE TABLE IF NOT EXISTS wla_sessions (
 rep INT PRIMARY KEY, digest BINARY(32) NOT NULL UNIQUE, rev INT NOT NULL,
 expires BIGINT NOT NULL) ENGINE=InnoDB");
$token=$_COOKIE[LOGIN_COOKIE]??'';
$digest=hash('sha256',$token,true);
function currentDevice($lock=''){
 global $digest;
 return query("SELECT s.rep,s.expires FROM wla_sessions s JOIN wla_users u ON u.rep=s.rep AND u.rev=s.rev
  WHERE s.digest=? AND u.enabled=1 AND s.expires>?".$lock,[$digest,time()])->fetch(PDO::FETCH_ASSOC);
}
$device=$token?currentDevice():false;
$logged=(bool)$device;
$rep=$logged?(int)$device['rep']:-1;
if($action!==''&&!$logged)reject('Войдите заново.',401);
if($logged){
 $csrf=hash_hmac('sha256','workline-csrf',$token);
 if((int)$device['expires']<time()+LIFE-86400){
  query('UPDATE wla_sessions SET expires=? WHERE digest=?',[time()+LIFE,$digest]);
  deviceCookie($token);
 }
}else{
 session_name('WLGUEST');
 ini_set('session.use_strict_mode','1');
 session_set_cookie_params(['path'=>PHP_SAPI==='cli-server'?'/':'/workline/','secure'=>PHP_SAPI!=='cli-server','httponly'=>true,'samesite'=>'Strict']);
 session_start();
 $csrf=$_SESSION['csrf']??=bin2hex(random_bytes(24));
}
if($post&&!hash_equals($csrf,$_POST['csrf']??$_SERVER['HTTP_X_CSRF']??''))reject('Обновите страницу для входа.',403);
if($post&&isset($_POST['logout'])){
 query('DELETE FROM wla_sessions WHERE digest=?',[$digest]);
 deviceCookie('');header('Location: ./',true,303);exit;
}
$setup=!query('SELECT enabled FROM wla_users WHERE rep=0')->fetchColumn();
$error='';
if($post&&isset($_POST['code'])&&$action===''){
 $handles=[];
 foreach(['ip-'.$_SERVER['REMOTE_ADDR']=>6,'all'=>100] as $source=>$max){
  $f=fopen(sys_get_temp_dir().'/wla-'.pinKey($source),'c+');
  if(!$f||!flock($f,LOCK_EX))reject('Попробуйте позже.',503);
  $tries=array_values(array_filter(json_decode(stream_get_contents($f),true)?:[],fn($v)=>$v>time()-600));
  if(count($tries)>=$max)reject('Слишком много попыток. Подождите 10 минут.',429);
  $handles[]=[$f,$tries];
 }
 $code=pinValue($_POST['code']);
 if($setup&&$code&&password_verify($_POST['password']??'',$config['hash'])){
  if($code!==pinValue($_POST['repeat']??''))reject('Коды не совпадают.');
  db()->beginTransaction();
  if(query("SELECT enabled FROM wla_users WHERE rep=0 FOR UPDATE")->fetchColumn())reject('Владелец уже создан.',409);
  assignPin(0,'Владелец',$code);
  db()->commit();
 }
 $user=query('SELECT * FROM wla_users WHERE pin=? AND enabled=1',[pinKey($code)])->fetch(PDO::FETCH_ASSOC);
 $ok=password_verify($code,$user['verifier']??$config['hash']);
 if($ok&&$user){
  $fresh=bin2hex(random_bytes(32));
  db()->beginTransaction();
  if(!query('SELECT 1 FROM wla_users WHERE rep=? AND enabled=1 AND rev=? FOR UPDATE',[$user['rep'],$user['rev']])->fetchColumn())reject('Повторите вход.',401);
  query('REPLACE INTO wla_sessions(rep,digest,rev,expires) VALUES(?,?,?,?)',[$user['rep'],hash('sha256',$fresh,true),$user['rev'],time()+LIFE]);
  db()->commit();
  if(!$logged)session_destroy();
  deviceCookie($fresh);
  header('Location: ./',true,303);exit;
 }
 foreach($handles as [$f,$tries]){
  $tries[]=time();rewind($f);ftruncate($f,0);fwrite($f,json_encode($tries));fclose($f);
 }
 $error=$setup?'Проверьте пароль и код.':'Неверный код или доступ закрыт.';
}
if(isset($_GET['photo'])){
 if(!$logged)reject('Войдите заново.',401);
 session_write_close();serveWL($_GET['photo'],$rep);
}
if($action!==''){
 if(!$logged||!$post)reject('Войдите заново.',401);
 if($rep!==0&&!in_array($action,['load','save','status','operate','geo','map'],true))reject('Только для владельца.',403);
 $in=json_decode(file_get_contents('php://input'),true);
 if($action==='operate'&&!empty($in['photo'])){
  db()->exec("CREATE TABLE IF NOT EXISTS wla_photos(kind VARCHAR(12),idx INT,photo_id CHAR(32) UNIQUE,jpeg MEDIUMBLOB,PRIMARY KEY(kind,idx)) ENGINE=InnoDB");
 }
 if(in_array($action,['geo','map'])){
  $raw=query('SELECT body FROM wla_workspace WHERE id=1')->fetchColumn();
  [$role,$index,$who]=profileWL(json_decode($raw)->data,$rep);
  geoWL($action,$in,$rep,$role,$who);
 }
 db()->beginTransaction();
 if($action==='status'){
  $v=query('SELECT version FROM wla_workspace WHERE id=1')->fetchColumn();
  db()->commit();jsonOut(['version'=>(int)$v]);
 }
 $row=query('SELECT version,body FROM wla_workspace WHERE id=1 FOR UPDATE')->fetch(PDO::FETCH_ASSOC);
 if(!currentDevice(' FOR UPDATE'))reject('Войдите заново.',401);
 $v=(int)$row['version'];
 $a=json_decode($row['body']??'null');

 [$role,$index,$who]=profileWL($a->data??null,$rep);
 if($action==='load'){
  $floor=max([0,...array_column($a->data->orders??[],'id')]);
  if($a)$a=viewWL($a,$role,$index,$rep);
  db()->commit();
  jsonOut(['rep'=>$rep,'role'=>$role,'index'=>$index,'name'=>$who,'version'=>$v,'floor'=>$floor,'body'=>$a?json_encode($a,JSON_UNESCAPED_UNICODE):null]);
 }
 if($action==='users'){
  $rows=query('SELECT rep,enabled FROM wla_users ORDER BY rep')->fetchAll(PDO::FETCH_ASSOC);
  db()->commit();jsonOut($rows);
 }
 if(($in['version']??-1)!==$v)reject('Есть изменения с другого устройства. Обновите страницу.',409);
 if($action==='operate'){
  executeWL($a,$in,$rep,$role,$index,$who);
 }elseif($action==='save'){
  $body=$in['body']??'';
  if(!is_string($body)||strlen($body)>7000000)reject('Слишком большой объём данных.');
  $b=json_decode($body);
  if(!is_array($b->data->reps??null)||!isset($b->data->reps[0])||!is_array($b->data->orders??null))reject('Ошибка данных.');
  if($role===0)$b=mergeRep($a,$b,$rep);
  elseif($role===6){
   checkWL(isset($b->fin->book)&&is_array($b->data->debt)&&count($b->data->debt)===count($a->shops));
   $a->fin=$b->fin;$a->data->debt=$b->data->debt;
   foreach($a->data->orders as $o)$o->paid=(bool)(getWL($b->data->orders,$o->id)->paid??false);
   $a->data->changes??=[];
   array_unshift($a->data->changes,(object)['at'=>moment(),'by'=>$who,'op'=>'Финансы','details'=>($b->data->audit[0]??'Операция бухгалтера')]);
   $b=$a;
  }else checkWL($role===5);
  unset($b->data->reserved);
  $a=$b;
 }elseif($action==='access'){
  $id=$in['id']??null;
  if(!is_int($id)||$id<0||(!isset($a->data->reps[$id])&&!isset($a->data->workers->$id)))reject('Выберите сотрудника.');
  $name=profileWL($a->data,$id)[2];
  if($id)query('DELETE FROM wla_sessions WHERE rep=?',[$id]);
  if(!empty($in['disable'])){
   if(!$id)reject('Нельзя отключить владельца.');
   query('UPDATE wla_users SET enabled=0,rev=rev+1,pin=NULL,verifier=NULL WHERE rep=?',[$id]);
  }else{
   assignPin($id,$name,pinValue($in['code']??''));
   if(!$id)query('UPDATE wla_sessions SET rev=rev+1 WHERE digest=?',[$digest]);
  }
 }else reject('Неизвестная операция.');
 checkWL(strlen(json_encode($a,JSON_UNESCAPED_UNICODE))<6900000,'Достигнут предел рабочего пространства.');
 query('UPDATE wla_workspace SET version=version+1,body=? WHERE id=1',[json_encode($a,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
 db()->commit();jsonOut(['version'=>$v+1]);
}
if($logged){require __DIR__.'/team.php';exit;}
?><!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="release" content="__BUILD__"><meta name="csrf" content="<?=$csrf?>">
<link rel="manifest" href="team.webmanifest"><link rel="icon" href="team-wl-32.png"><link rel="apple-touch-icon" href="team-wl-180.png">
<title>WorkLine · Вход</title><link rel="stylesheet" href="portal.css?v=__BUILD__"></head>
<body><main>

<section class="login"><picture><source media="(prefers-color-scheme:dark)" srcset="brand-dark.svg"><img src="brand-light.svg" alt="WorkLine"></picture>

<h1><?=$setup?'Первый вход владельца':'Вход в WorkLine'?></h1>
<p><?=$setup?'Введите пароль прежнего кабинета и задайте личный код из 9 цифр.':'Введите личный код из 9 цифр'?></p>
<form method="post"><input type="hidden" name="csrf" value="<?=$csrf?>">
<?php if($setup):?><input type="password" name="password" autocomplete="current-password" placeholder="Пароль владельца" required><?php endif?>
<label style="display:block;position:relative">
<input id="pin" type="password" inputmode="numeric" name="code" aria-label="Личный код" autocomplete="<?=$setup?'new-password':'current-password'?>" placeholder="000 000 000" maxlength="11" pattern="[0-9]{3} ?[0-9]{3} ?[0-9]{3}" required style="text-align:center;letter-spacing:4px;font-size:23px;color:transparent;caret-color:var(--red)">
<span id="dots" aria-hidden="true" style="position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;letter-spacing:4px;font-size:23px;white-space:pre"></span></label>
<?php if($setup):?><input type="password" inputmode="numeric" name="repeat" autocomplete="new-password" placeholder="Повторите 9 цифр" maxlength="11" required><?php endif?>
<p role="alert"><?=$error?></p><button><?=$setup?'Активировать владельца':'Войти'?></button></form>
<script>
const pin=document.querySelector('#pin')
function show(){pin.value=pin.value.replace(/\D/g,'').slice(0,9);document.querySelector('#dots').textContent=pin.value.replace(/\d/g,'•').match(/.{1,3}/g)?.join(' ')||''}
pin.oninput=show;window.onpageshow=show
</script></section></main></body></html>
