<?php
declare(strict_types=1);
if(!defined('WL'))exit;
function msUuid($s): string {return is_string($s)&&preg_match('/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iD',$s)?strtolower($s):'';}
function msId(array $r): string {
 $id=msUuid($r['id']??null);if($id)return $id;
 $href=$r['meta']['href']??'';return is_string($href)&&preg_match('~/([a-f0-9-]{36})(?:\?|$)~i',$href,$m)?msUuid($m[1]):'';
}
function msClean($v,int $limit=500):string {return is_string($v)?trim(mb_substr(str_replace(['<','>',"\0",'"',"'"],['‹','›','','”','’'],$v),0,$limit)):'';}
function msTables():void {
 db()->exec("CREATE TABLE IF NOT EXISTS wla_ms_source(kind VARCHAR(20),uid CHAR(36),idx INT NOT NULL DEFAULT -1,body LONGTEXT NOT NULL,stock_done TINYINT NOT NULL DEFAULT 0,PRIMARY KEY(kind,uid)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
 db()->exec("CREATE TABLE IF NOT EXISTS wla_ms_images(uid CHAR(36),pos INT,mime VARCHAR(40),picture MEDIUMBLOB,PRIMARY KEY(uid,pos)) ENGINE=InnoDB");
}
function msLock(array $in):array {
 db()->beginTransaction();$row=query('SELECT version,body FROM wla_workspace WHERE id=1 FOR UPDATE')->fetch(PDO::FETCH_ASSOC);
 if(!currentDevice(' FOR UPDATE'))reject('Войдите заново.',401);
 if(($in['version']??-1)!==(int)$row['version'])reject('Есть изменения с другого устройства. Обновите страницу.',409);
 $a=json_decode($row['body']??'null');if(!$a)reject('Сначала откройте кабинет владельца.');return [$a,(int)$row['version']];
}
function msCommit($a,int $v,array $out):never {
 cpEnsureWL($a);
 $body=json_encode($a,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);checkWL(strlen($body)<6900000,'Достигнут предел рабочего пространства.');
 query('UPDATE wla_workspace SET version=version+1,body=? WHERE id=1',[$body]);db()->commit();jsonOut($out+['version'=>$v+1]);
}
function msPage(string $kind,int $off,int $limit=100):array {
 $data=msGet(msEndpoints()[$kind],$kind==='pricetype'?[]:['limit'=>$limit,'offset'=>$off]);
 if(array_is_list($data))return [$data,count($data)];
 if(!is_array($data['rows']??null)||!is_int($data['meta']['size']??null))reject('Неожиданный формат списка МойСклад.',502);
 return [$data['rows'],$data['meta']['size']];
}
function msIds($raw):array {
 if(!is_array($raw)||count($raw)>10000)reject('Проверьте выбор записей.');$ids=[];
 foreach($raw as $v){$id=msUuid($v);if(!$id)reject('Недопустимый идентификатор.');$ids[$id]=true;}return $ids;
}
function msPrice($r,string $name):?float {
 foreach($r['salePrices']??[] as $p)if(mb_strtolower(trim((string)($p['priceType']['name']??'')))===$name&&is_numeric($p['value']??null)&&$p['value']>=0)return round((float)$p['value']/100,2);
 return null;
}
function msAdd($a,string $kind,array $r,string $uid):int {
 $d=$a->data;$f=$a->fin;$s=$a->stock;$name=msClean($r['name']??'');if($name==='')return -2;
 if($kind==='productfolder'){
  $d->msCategories??=(object)[];$d->msCategories->$uid=msClean(($r['pathName']??'')?($r['pathName'].' / '.$name):$name);return -1;
 }
 if($kind==='pricetype')return -1;
 if($kind==='employee'){
  foreach([...$d->reps,...array_values((array)($d->workers??[]))] as $v)if(mb_strtolower($v->name)===mb_strtolower($name))return -2;
  $i=count($d->reps);if($i>=100||query('SELECT rep FROM wla_users WHERE rep=?',[$i])->fetchColumn()!==false)return -2;
  $d->reps[]=(object)['name'=>msClean($name,70),'target'=>0,'active'=>null,'monthPlan'=>0,'routes'=>[[],[]]];
  $f->staff[]=(object)['name'=>msClean($name,70),'id'=>100+$i];query('INSERT IGNORE INTO wla_users(rep,label) VALUES(?,?)',[$i,msClean($name,70)]);return $i;
 }
 if($kind==='counterparty'){
  foreach($a->shops as $i=>$v)if(mb_strtolower($v)===mb_strtolower($name)&&!query('SELECT uid FROM wla_ms_source WHERE kind=? AND idx=?',['counterparty',$i])->fetchColumn())return -2;
  $i=count($a->shops);$address=msClean($r['actualAddress']??$r['legalAddress']??'');$full=$r['actualAddressFull']??$r['legalAddressFull']??[];
  $c=(object)['name'=>'','phone'=>msClean($r['phone']??''),'whatsapp'=>'','district'=>'','town'=>msClean($full['city']??''),'address'=>$address,'coords'=>'','comment'=>msClean($r['description']??''),'status'=>2,'hours'=>'','buyer'=>'','photo'=>''];
  $a->shops[]=$name;$a->addr[]=$address;$a->stops[]=[$address,''];$d->owners[]=0;$d->debt[]=0;$d->tasks[]='';
  $d->crm->$i=(object)['type'=>0,'discount'=>0,'prices'=>(object)[],'tiers'=>(object)[],'brand'=>(object)[],'limit'=>null,'days'=>14,'items'=>[],'cases'=>[],'contact'=>$c];return $i;
 }
 if($kind==='product'){
  $sku=msClean($r['article']??$r['code']??'');if($sku==='')$sku='MS-'.substr($uid,0,8);
  foreach($a->products as $v)if(($v->sku??'')===$sku)return -2;
  $i=count($a->products);$path=msClean($r['pathName']??'');$folder=msId($r['productFolder']??[]);$cat=$folder?'ms-'.$folder:($path?'ms-'.substr(hash('sha256',$path),0,24):'other');
  $bar='';foreach($r['barcodes']??[] as $b){foreach($b as $v)if(is_string($v)){$bar=msClean($v);break 2;}}
  $opt=msPrice($r,'опт');$retail=msPrice($r,'цена продажи розница');$qty=max(0,(int)($r['images']['meta']['size']??0));
  $images=[];for($j=0;$j<min(100,$qty);$j++)$images[]='./?msphoto='.$uid.'&p='.$j;
  $a->products[]=(object)['local'=>true,'id'=>10000+$i,'msId'=>$uid,'sku'=>$sku,'name'=>$name,'cat'=>$cat,'category'=>$path,'brand'=>'','barcode'=>$bar,'desc'=>msClean($r['description']??''),'price'=>($opt??0).' ₽','retailPrice'=>$retail,'wholesaleMissing'=>$opt===null||$opt<=0,'kg'=>max(0,(float)($r['weight']??0)),'liters'=>max(0,(float)($r['volume']??0)),'images'=>$images,'image'=>$images[0]??''];
  $s->site->on[]=0;$s->site->bad[]=0;$s->minimum[]=0;$d->rates[]=0;$s->pack[]=(object)['i'=>$i,'n'=>1,'c'=>1,'w'=>1,'x'=>10,'y'=>10,'z'=>10,'yuan'=>0];
  foreach($d->orders as $o)foreach(['q','actual','original','returned','prices','rates','costs'] as $k)if(isset($o->$k))$o->{$k}[]=0;
  return $i;
 }
 return -2;
}
function msImport(array $in):never {
 $kind=$in['kind']??'';$off=$in['offset']??0;
 if(!in_array($kind,['productfolder','pricetype','employee','counterparty','product'],true)||!is_int($off)||$off<0||$off>1000000)reject('Недопустимый раздел импорта.');
 $ids=msIds($in['ids']??null);if(!$ids)reject('Выберите записи.');
 [$rows,$total]=msPage($kind,$off);$next=$off+count($rows);if(!$rows&&$off<$total)reject('Не удалось получить страницу.',502);
 msTables();[$a,$v]=msLock($in);$added=0;$skipped=0;$conflicts=[];$matched=0;
 foreach($rows as $r){$uid=msId($r);if(!isset($ids[$uid]))continue;$matched++;
  if(query('SELECT uid FROM wla_ms_source WHERE kind=? AND uid=?',[$kind,$uid])->fetchColumn()){$skipped++;continue;}
  if(!empty($r['archived'])){$conflicts[]=msClean($r['name']??'').' — в архиве';continue;}
  $idx=msAdd($a,$kind,$r,$uid);if($idx===-2){$conflicts[]=msClean($r['name']??'').' — совпадение или недопустимая запись';continue;}
  query('INSERT INTO wla_ms_source(kind,uid,idx,body) VALUES(?,?,?,?)',[$kind,$uid,$idx,json_encode($r,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);$added++;
 }
 msCommit($a,$v,['added'=>$added,'skipped'=>$skipped,'conflicts'=>$conflicts,'matched'=>$matched,'next'=>$next,'total'=>$total]);
}
function msAll(string $kind):array {
 $map=[];$off=0;do{[$rows,$total]=msPage($kind,$off,1000);if(!$rows&&$off<$total)reject('Неполный отчёт остатков.',502);foreach($rows as $r){$id=msId($r);if(!$id)reject('Отчёт остатков не содержит идентификатор товара.',502);$map[$id]=$r;}$off+=count($rows);}while($off<$total);return $map;
}
function msStock(array $in):never {
 $ids=msIds($in['ids']??null);if(!$ids)reject('Выберите остатки.');
 $all=msAll('stockall');$stores=msAll('stockbystore');msTables();[$a,$v]=msLock($in);$added=0;$skipped=0;$conflicts=[];
 foreach($ids as $uid=>$_){$m=query('SELECT idx,stock_done FROM wla_ms_source WHERE kind=? AND uid=?',['product',$uid])->fetch(PDO::FETCH_ASSOC);
  if(!$m){$conflicts[]=$uid.' — товар не импортирован';continue;}$i=(int)$m['idx'];$p=$a->products[$i]??null;
  if(!$p||($p->msId??'')!==$uid){$conflicts[]=$uid.' — товар не найден';continue;}
  if((int)$m['stock_done']){$skipped++;continue;}
  $r=$all[$uid]??null;$n=$r['stock']??null;$by=$stores[$uid]['stockByStore']??[];$sum=0;foreach($by as $b){if(!is_numeric($b['stock']??null)){$sum=NAN;break;}$sum+=(float)$b['stock'];}
  if(!is_numeric($n)||$n<0||$n>100000000||floor((float)$n)!==(float)$n||abs((float)$n-$sum)>0.00001||!is_finite($sum)||($r['reserve']??0)!=0||($a->stock->site->on[$i]??0)!=0||!empty($a->stock->lots[$i])||($a->stock->site->bad[$i]??0)!=0||!empty(reserveWL($a->data)[$i])||array_filter($a->stock->ledger,fn($l)=>($l->i??-1)===$i)){$conflicts[]=$p->name.' — остаток, резерв или история требуют проверки';continue;}
  // No guessed purchase cost: stock report price is retained in the private source record.
  // Positive stock is imported only where a reliable numeric cost is supplied.
  if($n>0&&(!is_numeric($r['price']??null)||$r['price']<0)){$conflicts[]=$p->name.' — нет себестоимости';continue;}
  $cost=max(0,(float)($r['price']??0)/100);
  if($n>0){stockWL($a,$i,(int)$n,$cost,'Начальные остатки МойСклад','Владелец',$uid);$p->buy=$cost;}
  query('INSERT INTO wla_ms_source(kind,uid,idx,body) VALUES(?,?,?,?)',['stockall',$uid,$i,json_encode($r,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
  if(isset($stores[$uid]))query('INSERT INTO wla_ms_source(kind,uid,idx,body) VALUES(?,?,?,?)',['stockbystore',$uid,$i,json_encode($stores[$uid],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
  query('UPDATE wla_ms_source SET stock_done=1 WHERE kind=? AND uid=?',['product',$uid]);$added++;
 }
 msCommit($a,$v,['added'=>$added,'skipped'=>$skipped,'conflicts'=>$conflicts]);
}
function msDownload(string $url):array {
 global $config;
 if(!preg_match('~^https://api\.moysklad\.ru/api/remap/1\.2/download/[a-f0-9-]{36}(?:\?[^\r\n]*)?$~iD',$url))throw new RuntimeException('Недопустимая ссылка на изображение.');
 $body='';$tooLarge=false;$ch=curl_init($url);curl_setopt_array($ch,[CURLOPT_HTTPHEADER=>['Authorization: Bearer '.trim((string)$config['token'])],CURLOPT_ENCODING=>'gzip',CURLOPT_FOLLOWLOCATION=>true,CURLOPT_MAXREDIRS=>3,CURLOPT_UNRESTRICTED_AUTH=>false,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_REDIR_PROTOCOLS=>CURLPROTO_HTTPS,CURLOPT_CONNECTTIMEOUT=>8,CURLOPT_TIMEOUT=>24,CURLOPT_WRITEFUNCTION=>function($ch,$chunk)use(&$body,&$tooLarge){if(strlen($body)+strlen($chunk)>8000000){$tooLarge=true;return 0;}$body.=$chunk;return strlen($chunk);}]);
 $ok=curl_exec($ch);$status=curl_getinfo($ch,CURLINFO_RESPONSE_CODE);$curlError=curl_errno($ch);
 $rawType=(string)curl_getinfo($ch,CURLINFO_CONTENT_TYPE);curl_close($ch);
 $type=strtolower(trim(explode(';',$rawType,2)[0]));if(!preg_match('~^[a-z0-9.+-]{1,30}/[a-z0-9.+-]{1,50}$~D',$type))$type='не указан';
 $details='HTTP '.$status.', тип '.$type.', получено '.strlen($body).' байт';
 if($tooLarge)throw new RuntimeException('Фото превышает лимит 8 МБ ('.$details.').');
 if(!$ok)throw new RuntimeException('Сбой скачивания (cURL '.$curlError.', '.$details.').');
 if($status!==200)throw new RuntimeException('МойСклад или хранилище не отдали файл ('.$details.').');
 $info=@getimagesizefromstring($body);$mime=$info['mime']??'';
 if(!in_array($mime,['image/jpeg','image/png','image/webp','image/gif'],true))throw new RuntimeException('Ответ не является поддерживаемым изображением ('.$details.').');
 return [$mime,$body];
}
function msPhotoList():never {
 msTables();$rows=query("SELECT uid,body FROM wla_ms_source WHERE kind='product'")->fetchAll(PDO::FETCH_ASSOC);$done=[];foreach(query('SELECT uid,pos FROM wla_ms_images')->fetchAll(PDO::FETCH_ASSOC) as $p)$done[$p['uid']][(int)$p['pos']]=true;
 $out=[];foreach($rows as $r){$src=json_decode($r['body'],true);$n=min(100,(int)($src['images']['meta']['size']??0));for($i=0;$i<$n;$i++)if(empty($done[$r['uid']][$i]))$out[]=['id'=>$r['uid'],'pos'=>$i];}jsonOut($out);
}
function msPhoto(array $in):never {
 $uid=msUuid($in['id']??null);$pos=$in['pos']??-1;if(!$uid||!is_int($pos)||$pos<0||$pos>=100)reject('Недопустимое изображение.');msTables();
 $raw=query('SELECT body FROM wla_ms_source WHERE kind=? AND uid=?',['product',$uid])->fetchColumn();if(!$raw)reject('Товар не импортирован.',404);
 $src=json_decode($raw,true);if($pos>=($src['images']['meta']['size']??0))reject('Изображение не найдено.',404);
 if(query('SELECT pos FROM wla_ms_images WHERE uid=? AND pos=?',[$uid,$pos])->fetchColumn()!==false)jsonOut(['skipped'=>true]);
 $page=msGet('entity/product/'.$uid.'/images',['limit'=>100]);$r=$page['rows'][$pos]??null;
 if(!is_array($r))reject('Изображение не найдено в МойСклад.',502);
 try{[$mime,$body]=msDownload($r['meta']['downloadHref']??'');}catch(RuntimeException $e){reject($e->getMessage(),502);}
 if(!currentDevice())reject('Войдите заново.',401);
 query('INSERT IGNORE INTO wla_ms_images(uid,pos,mime,picture) VALUES(?,?,?,?)',[$uid,$pos,$mime,$body]);jsonOut(['skipped'=>false]);
}
function msServePhoto(string $id,$pos):never {
 $uid=msUuid($id);if(!$uid||!is_string($pos)||!ctype_digit($pos)||(int)$pos>=100)reject('Нет фотографии.',404);
 $row=query('SELECT mime,picture FROM wla_ms_images WHERE uid=? AND pos=?',[$uid,(int)$pos])->fetch(PDO::FETCH_ASSOC);if(!$row)reject('Нет фотографии.',404);
 header('Content-Type: '.$row['mime']);echo $row['picture'];exit;
}
