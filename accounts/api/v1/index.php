<?php
declare(strict_types=1);
define('WL',true);
define('WL_API',true);
require dirname(__DIR__,2).'/app/bootstrap.php';
if(!$post)reject('Используйте POST.',405);
$action=$_GET['route']??'';
if(!in_array($action,['ticket','load','status','save','operate','users','access','geo','map','ms-scan','ms-import','ms-stock','ms-photo','ms-photo-list','ms-doc-import','ms-doc-list','ms-doc-detail'],true))reject('Неизвестный маршрут.',404);
if($action==='ticket')jsonOut(['ticket'=>apiTicket(time()+900)]);
requireTicket();
if(!str_starts_with(strtolower($_SERVER['CONTENT_TYPE']??''),'application/json'))reject('Ожидается JSON.',415);

 if($rep!==0&&!in_array($action,['load','save','status','operate','geo','map','ms-doc-list','ms-doc-detail'],true))reject('Только для владельца.',403);
 $in=json_decode(file_get_contents('php://input'),true);
 if(!is_array($in))reject('Проверьте JSON.');
 $preview=array_key_exists('_previewRole',$in);
 if($preview){
  if($rep!==0)reject('Только для владельца.',403);
  if(!in_array($in['_previewRole'],[0,1,2,3,6],true))reject('Неизвестная роль.');
  if(!in_array($action,['load','status','map'],true))reject('Режим просмотра: изменения не сохраняются.',403);
  if($action==='map'&&$in['_previewRole']!==3)reject('Нет доступа.',403);
 }
 if(in_array($action,['ms-scan','ms-import','ms-stock','ms-photo','ms-photo-list','ms-doc-import','ms-doc-list','ms-doc-detail'],true)){
  if(!currentDevice())reject('Войдите заново.',401);
  require dirname(__DIR__,2).'/app/moysklad.php';
  require dirname(__DIR__,2).'/app/ms-import.php';
  require dirname(__DIR__,2).'/app/ms-documents.php';
  match($action){'ms-scan'=>msScan($in),'ms-import'=>msImport($in),'ms-stock'=>msStock($in),'ms-photo'=>msPhoto($in),'ms-photo-list'=>msPhotoList(),'ms-doc-import'=>msDocImport($in),'ms-doc-list'=>msDocList($in),'ms-doc-detail'=>msDocDetail($in)};
 }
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
 cpEnsureWL($a);

 [$role,$index,$who]=profileWL($a->data??null,$rep);
 if($action==='load'){
  $floor=max([0,...array_column($a->data->orders??[],'id')]);
  $viewUid=$rep;
  if($preview){
   if(!$a)reject('Сначала откройте кабинет владельца.');
   [$role,$index,$who,$viewUid]=previewWL($a->data,$in['_previewRole'],$in['_previewUid']??null);
  }
  if($a)$a=viewWL($a,$role,$index,$viewUid);
  db()->commit();
  jsonOut(['rep'=>$viewUid,'role'=>$role,'index'=>$index,'name'=>$who,'preview'=>$preview,'version'=>$v,'floor'=>$floor,'body'=>$a?json_encode($a,JSON_UNESCAPED_UNICODE):null]);
 }
 if($action==='users'){
  $rows=query('SELECT rep,enabled FROM wla_users ORDER BY rep')->fetchAll(PDO::FETCH_ASSOC);
  db()->commit();jsonOut($rows);
 }
 if(($in['version']??-1)!==$v)reject('Есть изменения с другого устройства. Обновите страницу.',409);
 if($action==='operate'){
  if(in_array($in['op']??'',['warehouseNew','warehouseMove','localBuy','rateSet','localReceive','localOffset','localPay'],true)){
   query("INSERT INTO wla_upgrade_snapshot(release_id,version,body) SELECT 'depots-v1',version,body FROM wla_workspace WHERE id=1 AND body IS NOT NULL AND NOT EXISTS (SELECT 1 FROM wla_upgrade_snapshot WHERE release_id='depots-v1')");
  }
  executeWL($a,$in,$rep,$role,$index,$who);
 }elseif($action==='save'){
  $body=$in['body']??'';
  if(!is_string($body)||strlen($body)>7000000)reject('Слишком большой объём данных.');
  $b=json_decode($body);
  if(!is_array($b->data->reps??null)||!isset($b->data->reps[0])||!is_array($b->data->orders??null))reject('Ошибка данных.');
  foreach(['depots','transfers','localBuys','agentPrices'] as $field){
   if(isset($a->data->$field))$b->data->$field=$a->data->$field;else unset($b->data->$field);
  }
  if($a&&in_array($role,[5,6],true)){
   foreach(['pays'=>'localOffset','book'=>'localBuy'] as $list=>$flag){
    $protected=function($rows)use($flag){
     $out=[];foreach($rows as $item)if(isset($item->$flag))$out[]=[$item->id,$item->$flag,$item->n,$item->status??null,$item->from??null,$item->to??null,$item->i??null];
     return $out;
    };
    checkWL($protected($a->fin->$list??[])===$protected($b->fin->$list??[]),'Изменены связанные платежи.');
   }
  }
  if(in_array($role,[5,6],true))payrollProtectWL($a,$b);
  if($role===0)$b=mergeRep($a,$b,$rep);
  elseif($role===6){
   checkWL(isset($b->fin->book)&&is_array($b->data->debt)&&count($b->data->debt)===count($a->shops));
   $a->fin=$b->fin;$a->data->debt=$b->data->debt;
   foreach($a->data->orders as $o)$o->paid=(bool)(getWL($b->data->orders,$o->id)->paid??false);
   $a->data->changes??=[];
   array_unshift($a->data->changes,(object)['at'=>moment(),'by'=>$who,'op'=>'Финансы','details'=>($b->data->audit[0]??'Операция бухгалтера')]);
   $b=$a;
  }else checkWL($role===5);
  if($a){$b->data->counterparties=$a->data->counterparties;foreach($b->stock->docs??[] as $doc){
   if(!isset($doc->counterpartyId))continue;$cp=is_int($doc->counterpartyId)?cpFindWL($a,$doc->counterpartyId):null;
   checkWL($cp&&$cp->supplier,'Выберите зарегистрированного поставщика.');
  }}else unset($b->data->counterparties);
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
 cpEnsureWL($a);
 checkWL(strlen(json_encode($a,JSON_UNESCAPED_UNICODE))<6900000,'Достигнут предел рабочего пространства.');
 query('UPDATE wla_workspace SET version=version+1,body=? WHERE id=1',[json_encode($a,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
 db()->commit();jsonOut(['version'=>$v+1]);
