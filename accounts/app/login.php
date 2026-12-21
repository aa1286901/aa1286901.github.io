<?php
declare(strict_types=1);
if(!defined('WL')){http_response_code(404);exit;}
if($post&&isset($_POST['logout'])){
 query('DELETE FROM wla_sessions WHERE digest=?',[$digest]);
 deviceCookie('');header('Location: ./',true,303);exit;
}
$setup=!query('SELECT enabled FROM wla_users WHERE rep=0')->fetchColumn();
$error='';
if($post&&isset($_POST['code'])){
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
