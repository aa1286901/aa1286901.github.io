<?php
declare(strict_types=1);
if(!defined('WL')){http_response_code(404);exit;}
const LOGIN_COOKIE='WLDEVICE';
const LIFE=180*86400;
function deviceCookie(string $token):void{
 setcookie(LOGIN_COOKIE,$token,['expires'=>$token?time()+LIFE:1,'path'=>PHP_SAPI==='cli-server'?'/':'/workline/','secure'=>PHP_SAPI!=='cli-server','httponly'=>true,'samesite'=>'Strict']);
}
$post=$_SERVER['REQUEST_METHOD']==='POST';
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
if(defined('WL_API')&&!$logged)reject('Войдите заново.',401);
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

function apiTicket(int $expires): string {
 global $token;
 return $expires.'.'.hash_hmac('sha256','workline/api/v1:'.$expires,$token);
}
function requireTicket(): void {
 $value=$_SERVER['HTTP_AUTHORIZATION']??$_SERVER['REDIRECT_HTTP_AUTHORIZATION']??'';
 if($value===''&&function_exists('getallheaders'))$value=array_change_key_case(getallheaders())['authorization']??'';
 if($value==='')$value=$_SERVER['HTTP_X_WORKLINE_AUTHORIZATION']??'';
 if(!preg_match('/^Bearer ([0-9]{10})\.[a-f0-9]{64}$/D',$value,$m)
  ||!hash_equals('Bearer '.apiTicket((int)$m[1]),$value))reject('Неверный токен API.',403);
 if((int)$m[1]<=time())reject('Обновите токен API.',401);
}
