<?php
declare(strict_types=1);
if(!defined('WL'))exit;
// Historical copies only, in tables separate from the operational workspace.
function msDocKinds():array{return [
 'customerorder'=>'Заказ покупателя','demand'=>'Отгрузка','salesreturn'=>'Возврат покупателя','invoiceout'=>'Счёт покупателю',
 'purchaseorder'=>'Заказ поставщику','supply'=>'Приёмка','purchasereturn'=>'Возврат поставщику','invoicein'=>'Счёт поставщика',
 'paymentin'=>'Входящий платёж','paymentout'=>'Исходящий платёж','cashin'=>'Приходный ордер','cashout'=>'Расходный ордер',
 'move'=>'Перемещение','inventory'=>'Инвентаризация','enter'=>'Оприходование','loss'=>'Списание','internalorder'=>'Внутренний заказ',
 'retaildemand'=>'Розничная продажа','retailsalesreturn'=>'Розничный возврат','prepayment'=>'Предоплата','prepaymentreturn'=>'Возврат предоплаты'];}
function msDocKind($v):string{if(!is_string($v)||!isset(msDocKinds()[$v]))reject('Недопустимый тип документа.');return $v;}
function msDocDate($v):string{
 return is_string($v)&&preg_match('/^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?)?$/D',$v)?substr(str_replace('T',' ',$v),0,19):'';
}
function msDocRef($v):?array{
 if(!is_array($v))return null;$h=$v['meta']['href']??'';
 if(!is_string($h)||!preg_match('~^https://api\.moysklad\.ru/api/remap/1\.2/entity/([a-z]+)/(\w{8}(?:-\w{4}){3}-\w{12})(?:\?[^\r\n]*)?$~iD',$h,$m))return null;
 $id=msUuid($m[2]);return $id?['kind'=>strtolower($m[1]),'id'=>$id,'name'=>msClean($v['name']??'')]:null;
}
function msDocNumber($v):?float{return is_numeric($v)&&is_finite((float)$v)?(float)$v:null;}
function msDocNormalize(string $kind,string $id,array $r,array $rows):array{
 $links=[];foreach($r as $k=>$v){if(!is_array($v))continue;
  foreach(array_is_list($v)?$v:[$v] as $entry){$ref=msDocRef($entry);if(!$ref||!isset(msDocKinds()[$ref['kind']])||($ref['kind']===$kind&&$ref['id']===$id))continue;
   $links[$ref['kind'].':'.$ref['id']]=$ref+['amount'=>msDocNumber($entry['linkedSum']??null)];
  }
 }
 $lines=[];foreach($rows as $p){if(!is_array($p))continue;$ref=msDocRef($p['assortment']??null);$lines[]=['id'=>msId($p),'item'=>$ref,'name'=>msClean($p['assortment']['name']??$p['name']??''),'quantity'=>msDocNumber($p['quantity']??null),'price'=>msDocNumber($p['price']??null),'discount'=>msDocNumber($p['discount']??null),'vat'=>msDocNumber($p['vat']??null),'sum'=>msDocNumber($p['sum']??null)];}
 $out=['kind'=>$kind,'id'=>$id,'name'=>msClean($r['name']??''),'moment'=>msDocDate($r['moment']??''),'updated'=>msDocDate($r['updated']??''),'applicable'=>is_bool($r['applicable']??null)?$r['applicable']:null,'description'=>msClean($r['description']??'',4000),'paymentPurpose'=>msClean($r['paymentPurpose']??'',4000),'incomingNumber'=>msClean($r['incomingNumber']??''),'incomingDate'=>msDocDate($r['incomingDate']??''),'sum'=>msDocNumber($r['sum']??null),'paidSum'=>msDocNumber($r['payedSum']??$r['paidSum']??null),'agent'=>msDocRef($r['agent']??null),'organization'=>msDocRef($r['organization']??null),'store'=>msDocRef($r['store']??null),'sourceStore'=>msDocRef($r['sourceStore']??null),'targetStore'=>msDocRef($r['targetStore']??null),'owner'=>msDocRef($r['owner']??null),'state'=>msDocRef($r['state']??null),'stateName'=>msClean($r['state']['name']??''),'currency'=>msClean($r['rate']['currency']['name']??''),'rate'=>msDocNumber($r['rate']['value']??null),'links'=>array_values($links),'lines'=>$lines];
 return $out;
}
function msDocTables():void{
 db()->exec("CREATE TABLE IF NOT EXISTS wla_ms_documents(kind VARCHAR(24),uid CHAR(36),name VARCHAR(500) NOT NULL,moment VARCHAR(19) NOT NULL,agent CHAR(36) NOT NULL DEFAULT '',summary TEXT NOT NULL,body LONGTEXT NOT NULL,PRIMARY KEY(kind,uid),INDEX ms_doc_moment(moment),INDEX ms_doc_agent(agent)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
 db()->exec("CREATE TABLE IF NOT EXISTS wla_ms_doc_items(kind VARCHAR(24),uid CHAR(36),item CHAR(36),PRIMARY KEY(kind,uid,item),INDEX ms_doc_item(item)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
 db()->exec("CREATE TABLE IF NOT EXISTS wla_ms_doc_links(kind VARCHAR(24),uid CHAR(36),target_kind VARCHAR(24),target_uid CHAR(36),PRIMARY KEY(kind,uid,target_kind,target_uid),INDEX ms_doc_target(target_kind,target_uid)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}
function msDocFetch(string $kind,string $id):array{
 $path='entity/'.$kind.'/'.$id;
 // Names can be resolved via expanded entities; positions are paged separately.
 $r=msGet($path);$expand=[];foreach(['agent','organization','store','sourceStore','targetStore','owner','state'] as $k)if(isset($r[$k]['meta']))$expand[]=$k;if(isset($r['rate']['currency']['meta']))$expand[]='rate.currency';
 if($expand)$r=msGet($path,['expand'=>implode(',',$expand)]);
 if(msId($r)!==$id)reject('МойСклад вернул другой документ.',502);
 $rows=[];if(array_key_exists('positions',$r)){
  $off=0;$expected=null;
  do{$page=msGet($path.'/positions',['limit'=>100,'offset'=>$off,'expand'=>'assortment']);$size=$page['meta']['size']??null;$batch=$page['rows']??null;
   if(!is_int($size)||$size<0||$size>10000||!is_array($batch)||($expected!==null&&$expected!==$size)||(!$batch&&$off<$size))reject('Позиции документа изменились или получены не полностью. Повторите импорт.',502);
   $expected=$size;foreach($batch as $p){if(!is_array($p)||!msId($p)||isset($rows[msId($p)]))reject('Некорректная или повторная позиция документа.',502);$rows[msId($p)]=$p;}$off+=count($batch);
  }while($off<$expected);
  if(count($rows)!==$expected)reject('Не все позиции получены.',502);
 }
 return msDocNormalize($kind,$id,$r,array_values($rows));
}
function msDocStore(array $doc):bool{
 $kind=$doc['kind'];$id=$doc['id'];$body=json_encode($doc,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);if(strlen($body)>6000000)reject('Документ слишком большой для импорта.',413);
 $summary=$doc;unset($summary['lines'],$summary['links'],$summary['description'],$summary['paymentPurpose']);
 $result=query('INSERT IGNORE INTO wla_ms_documents(kind,uid,name,moment,agent,summary,body) VALUES(?,?,?,?,?,?,?)',[$kind,$id,$doc['name'],$doc['moment'],$doc['agent']['id']??'',json_encode($summary,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$body]);
 $added=$result->rowCount()>0;
 if($added){foreach($doc['lines'] as $l)if($l['item'])query('INSERT IGNORE INTO wla_ms_doc_items VALUES(?,?,?)',[$kind,$id,$l['item']['id']]);foreach($doc['links'] as $l)query('INSERT IGNORE INTO wla_ms_doc_links VALUES(?,?,?,?)',[$kind,$id,$l['kind'],$l['id']]);}
 return $added;
}
function msDocImport(array $in):never{
 $kind=msDocKind($in['kind']??null);$id=msUuid($in['id']??null);if(!$id)reject('Выберите документ.');
 msDocTables();if(query('SELECT uid FROM wla_ms_documents WHERE kind=? AND uid=?',[$kind,$id])->fetchColumn())jsonOut(['skipped'=>true]);
 $doc=msDocFetch($kind,$id);
 db()->beginTransaction();if(!currentDevice(' FOR UPDATE'))reject('Войдите заново.',401);
 $added=msDocStore($doc);db()->commit();jsonOut(['skipped'=>!$added,'positions'=>count($doc['lines']),'links'=>count($doc['links'])]);
}
function msDocScope():void{
 global $rep;if($rep===0)return;
 $a=json_decode(query('SELECT body FROM wla_workspace WHERE id=1')->fetchColumn());
 [$role]=profileWL($a->data??null,$rep);if($role!==6)reject('История доступна владельцу и бухгалтеру.',403);
}
function msDocList(array $in):never{
 msDocScope();msDocTables();msTables();$kind=$in['kind']??'';$off=$in['offset']??0;if(!is_int($off)||$off<0||$off>1000000)reject('Проверьте страницу.');
 $w=[];$p=[];if($kind!==''){$w[]='d.kind=?';$p[]=msDocKind($kind);}
 $q=msClean($in['q']??'',150);if($q!==''){$w[]='d.name LIKE ?';$p[]='%'.$q.'%';}
 foreach(['from'=>' >= ','to'=>' <= '] as $key=>$op)if(!empty($in[$key])){$date=msDocDate($in[$key]);if(strlen($date)!==10)reject('Укажите корректные даты.');$w[]='d.moment'.$op.'?';$p[]=$date.($key==='to'?' 23:59:59':' 00:00:00');}
 foreach(['shop'=>'counterparty','product'=>'product'] as $key=>$type)if(isset($in[$key])){
  $i=$in[$key];if(!is_int($i)||$i<0)reject('Неизвестная карточка.');$ids=query('SELECT uid FROM wla_ms_source WHERE kind=? AND idx=?',[$type,$i])->fetchAll(PDO::FETCH_COLUMN);
  if(!$ids){jsonOut(['rows'=>[],'total'=>0,'next'=>$off]);}
  $marks=implode(',',array_fill(0,count($ids),'?'));$w[]=$key==='shop'?"d.agent IN ($marks)":"EXISTS(SELECT 1 FROM wla_ms_doc_items l WHERE l.kind=d.kind AND l.uid=d.uid AND l.item IN ($marks))";array_push($p,...$ids);
 }
 $where=$w?' WHERE '.implode(' AND ',$w):'';$total=(int)query('SELECT COUNT(*) FROM wla_ms_documents d'.$where,$p)->fetchColumn();
 $rows=[];foreach(query('SELECT summary FROM wla_ms_documents d'.$where.' ORDER BY d.moment DESC,d.kind,d.uid LIMIT 50 OFFSET '.$off,$p)->fetchAll(PDO::FETCH_COLUMN) as $raw){$d=json_decode($raw,true);unset($d['lines'],$d['links'],$d['description']);$rows[]=$d;}
 jsonOut(['rows'=>$rows,'total'=>$total,'next'=>$off+count($rows)]);
}
function msDocDetail(array $in):never{
 msDocScope();msDocTables();$kind=msDocKind($in['kind']??null);$id=msUuid($in['id']??null);if(!$id)reject('Выберите документ.');
 $raw=query('SELECT body FROM wla_ms_documents WHERE kind=? AND uid=?',[$kind,$id])->fetchColumn();if(!$raw)reject('Документ ещё не импортирован.',404);$d=json_decode($raw,true);
 $links=[];foreach($d['links'] as $l){$n=query('SELECT name FROM wla_ms_documents WHERE kind=? AND uid=?',[$l['kind'],$l['id']])->fetchColumn();$links[$l['kind'].':'.$l['id']]=$l+['present'=>$n!==false,'title'=>$n===false?$l['name']:$n];}
 foreach(query('SELECT d.kind,d.uid,d.name FROM wla_ms_doc_links l JOIN wla_ms_documents d ON d.kind=l.kind AND d.uid=l.uid WHERE l.target_kind=? AND l.target_uid=?',[$kind,$id])->fetchAll(PDO::FETCH_ASSOC) as $r){$k=$r['kind'].':'.$r['uid'];if(!isset($links[$k]))$links[$k]=['kind'=>$r['kind'],'id'=>$r['uid'],'title'=>$r['name'],'present'=>true,'amount'=>null];}
 $d['links']=array_values($links);jsonOut($d);
}
