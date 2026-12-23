<?php
declare(strict_types=1);
if(!defined('WL'))exit;
require_once __DIR__.'/document-chain.php';
require_once __DIR__.'/payroll.php';
function checkWL($ok,$msg='Нет доступа к операции.'){if(!$ok)reject($msg,403);}
function imageWL($raw,$kind,$idx){
 checkWL(is_string($raw)&&strlen($raw)<160000&&str_starts_with($raw,'data:image/jpeg;base64,'));
 $jpg=base64_decode(substr($raw,23),true);
 $size=$jpg?@getimagesizefromstring($jpg):false;
 checkWL($size&&$size[2]===IMAGETYPE_JPEG&&max($size[0],$size[1])<=512,'Проверьте фотографию.');
 $key=bin2hex(random_bytes(16));
 query('REPLACE INTO wla_photos(kind,idx,photo_id,jpeg) VALUES(?,?,?,?)',[$kind,$idx,$key,$jpg]);
 return './?photo='.$key;
}
function serveWL($key,$uid){
 $row=query('SELECT * FROM wla_photos WHERE photo_id=?',[$key])->fetch(PDO::FETCH_ASSOC);
 if(!$row)reject('Нет фотографии.',404);
 if($uid&&$row['kind']==='shop'){
  $a=json_decode(query('SELECT body FROM wla_workspace WHERE id=1')->fetchColumn());
  [$r,$k]=profileWL($a->data,$uid);
  $i=(int)$row['idx'];
  if($r===0)checkWL($a->data->owners[$i]===$k);
  if($r===2){
   $view=viewWL($a,$r,$k,$uid);
   checkWL(!empty($view->shops[$i]));
  }
 }
 header('Content-Type: image/jpeg');echo $row['jpeg'];exit;
}
function moment(){return (int)round(microtime(true)*1000);}
function strWL($x,$required=false){
 checkWL(is_string($x)&&mb_strlen($x)<=500&&!preg_match('/[<>\x00]/',$x),'Проверьте текст поля.');
 $x=trim($x);checkWL(!$required||$x!=='','Заполните обязательные поля.');return $x;
}
function numWL($x,$min=0,$max=100000000){
 checkWL(is_int($x)&&$x>=$min&&$x<=$max,'Проверьте число.');return $x;
}
function getWL($list,$id){
 foreach($list as $x)if($x->id===$id)return $x;
 reject('Запись не найдена.',404);
}
function profileWL($d,$uid){
 if(!$uid)return [5,0,'Владелец'];
 if($uid<10000&&isset($d->reps[$uid]))return [0,$uid,$d->reps[$uid]->name];
 $p=$d->workers->{$uid}??null;checkWL($p);return [$p->role,$p->index,$p->name];
}
// Resolve an owner-only, read-only view. Missing employees get an empty temporary
// identity in the decoded response, never in the stored workspace.
function previewWL($d,int $role,$requested){
 $labels=[0=>'Торговый представитель',1=>'Заведующий складом',2=>'Водитель',3=>'РОП',6=>'Бухгалтер'];
 $choices=[];
 if($role===0){
  foreach($d->reps as $uid=>$p)if($uid>0)$choices[$uid]=[$role,$uid,$p->name,$uid];
 }else{
  foreach(($d->workers??[]) as $uid=>$p)if($p->role===$role)$choices[(int)$uid]=[$role,$p->index,$p->name,(int)$uid];
 }
 if($requested!==null){
  if(!is_int($requested)||!isset($choices[$requested]))reject('Сотрудник не найден.',404);
  return $choices[$requested];
 }
 if($choices)return reset($choices);
 $name=$labels[$role];$index=0;$uid=-1;
 if($role===0){
  $index=count($d->reps);$uid=$index;
  $d->reps[]=(object)['name'=>$name,'routes'=>[[],[]],'target'=>0,'active'=>null,'monthPlan'=>0];
 }
 if($role===2){
  $index=count($d->drivers);
  $d->drivers[]=(object)['name'=>$name,'phone'=>''];
 }
 return [$role,$index,$name,$uid];
}
function geoWL($action,$in,$uid,$role,$name){
 db()->exec("CREATE TABLE IF NOT EXISTS wla_geo (uid INT PRIMARY KEY, label VARCHAR(100), active TINYINT, daykey CHAR(10), points LONGTEXT) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
 $day=gmdate('Y-m-d',time()+10800);
 if($action==='map'){
  checkWL(in_array($role,[3,5]));
  jsonOut(query('SELECT * FROM wla_geo WHERE daykey=?',[$day])->fetchAll(PDO::FETCH_ASSOC));
 }
 checkWL(in_array($role,[0,2]));
 db()->beginTransaction();
 if(!currentDevice(' FOR UPDATE'))reject('Войдите заново.',401);
 $r=query('SELECT * FROM wla_geo WHERE uid=? FOR UPDATE',[$uid])->fetch(PDO::FETCH_ASSOC);
 $on=(bool)($r['active']??0)&&$r['daykey']===$day;
 $pts=($r['daykey']??'')===$day?json_decode($r['points']):[];
 if(isset($in['on']))$on=$in['on']===true;
 if(isset($in['lat'])){
  checkWL($on&&is_numeric($in['lat'])&&abs($in['lat'])<=90&&is_numeric($in['lon'])&&abs($in['lon'])<=180);
  $pts[]=[(float)$in['lat'],(float)$in['lon'],moment(),strWL($in['note']??'')];
 }
 if(isset($in['on'])||isset($in['lat']))
  query('REPLACE INTO wla_geo VALUES(?,?,?,?,?)',[$uid,$name,(int)$on,$day,json_encode(array_slice($pts,-2000))]);
 db()->commit();jsonOut(['on'=>$on]);
}
function reserveWL($d,$skip=-1){
 $out=[];
 foreach($d->orders as $o)if($o->id!==$skip&&in_array($o->s,[0,1,6,7,8,9,10,11]))
  foreach($o->q as $k=>$n)$out[$k]=($out[$k]??0)+$n;
 return $out;
}
function viewWL($a,$role,$index,$uid){
 cpEnsureWL($a);cpScopeWL($a,$role);
 $selfPay=payrollViewWL($a,$uid,$role,$index);
 $d=$a->data;
 $d->reserved=(object)reserveWL($d);
 attachOrderDocumentsWL($a);
 if(in_array($role,[1,5],true))$d->purchaseQueue=purchaseQueueWL($a);else unset($d->purchaseQueue);
 foreach($d->reps as $person)if(isset($person->routeDay)&&$person->routeDay!==gmdate('Y-m-d',time()+10800))$person->routes[0]=[];
 foreach($a->products as $k=>$product)if(in_array($role,[1,3,5]))$product->fifo=$a->stock->lots[$k][0]->cost??null;
 if(in_array($role,[5,6]))return $a;
 unset($d->workers,$d->audit,$d->changes,$d->payrollTerms);
 $d->audit=[];
 if($role===0){
  foreach($a->products as $k=>$product)if(isset($d->agentPrices->$index->$k))$product->price=($d->agentPrices->$index->$k/100).' ₽';
  unset($d->depots,$d->transfers,$d->localBuys,$d->agentPrices);
  $a=projectRep($a,$index);
  $d->collections=subset($d->collections??[],fn($x)=>$x->uid===$uid||($d->owners[$x->i]??-1)===$index);
  $d->sales->history=[];$d->sales->requests=[];$d->sales->returns=[];$d->sales->exceptions=[];
  foreach($d->orders as $o)unset($o->costs);
  foreach($a->products as $p)unset($p->buy,$p->fifo);
  foreach($a->fin->bills as $x)if(isset($x->o))$x->o=(object)['id'=>$x->o->id];
  unset($d->adjustments,$d->receipts,$d->tripHistory);
  $d->payrollSelf=$selfPay;
  return $a;
 }
 if($role===3){
  $d->purchaseHistory=[];
  foreach($a->stock->docs??[] as $doc){
   $d->purchaseHistory[]=(object)array_intersect_key((array)$doc,array_flip(['id','counterpartyId','date','eta','done','sent','cancel']));
  }
 }
 if(in_array($role,[1,3],true)){
  foreach($d->depots??[] as $depot)foreach($depot->lots as $lots)foreach($lots as $lot)unset($lot->cost);
  if($role===1)foreach($d->localBuys??[] as $buy)unset($buy->cost,$buy->paid,$buy->events);
  if($role===3)foreach($d->localBuys??[] as $buy)unset($buy->events);
 }else unset($d->depots,$d->transfers,$d->localBuys);
 if($role!==3)unset($d->agentPrices);
 $a->fin=null;
 $a->stock=(object)['site'=>$a->stock->site];
 $a->data=$d=(object)array_intersect_key((array)$d,array_flip(['debt','tasks','orders','visits','trips','reps','owners','drivers','crm','reserved','collections','adjustments','receipts','tripHistory','purchaseQueue','counterparties','purchaseHistory','depots','transfers','localBuys','agentPrices']));
 $d->team=$d->cars=$d->audit=$d->cash=$d->payments=$d->rates=[];
 $d->sales=(object)['lists'=>[]];
 foreach($d->crm as $k=>$p)$d->crm->$k=(object)['contact'=>$p->contact??(object)[]];
 if($role!==1)unset($d->adjustments);
 if($role===3){
  $d->receipts=array_map(fn($r)=>(object)array_intersect_key((array)$r,array_flip(['id','counterpartyId','i','n','at'])), $d->receipts??[]);
 }elseif($role!==1)unset($d->receipts);
 if($role===1){$d->collections=[];$d->debt=array_fill(0,count($a->shops),0);foreach(($d->receipts??[]) as $receipt)unset($receipt->cost);}
 if($role===2){
  $d->trips=subset($d->trips,fn($t)=>$t->driver===$index);
  $ids=[];foreach($d->trips as $t)$ids=array_merge($ids,$t->ids);
  $d->orders=subset($d->orders,fn($o)=>in_array($o->id,$ids,true));
  $visible=array_column($d->orders,'i');
  foreach($a->shops as $i=>$s)if(!in_array($i,$visible,true)){
   $a->shops[$i]=$a->addr[$i]='';$a->stops[$i]=['',''];$d->debt[$i]=0;unset($d->crm->{$i});
  }
  // Preserve the driver's original index without exposing other employees.
  // Nonzero PHP array keys alone serialize to an object, not a JSON list.
  $driver=$d->drivers[$index]??(object)['name'=>'Водитель','phone'=>''];
  $d->drivers=array_fill(0,$index+1,(object)['name'=>'','phone'=>'']);
  $d->drivers[$index]=$driver;
  $d->tripHistory=[];$d->reserved=(object)[];
  $a->stock->site->on=$a->stock->site->bad=[];
  foreach($a->products as $p)unset($p->buy,$p->fifo);
  foreach($d->orders as $o)unset($o->costs);
  $d->collections=subset($d->collections??[],fn($x)=>$x->uid===$uid||($x->state==='wait'&&in_array($x->i,$visible,true)));
 }
 if($role!==3){
  $d->visits=$d->tasks=[];
  $d->reps=[(object)['name'=>'','routes'=>[[],[]],'active'=>null]];
 }
 $d->payrollSelf=$selfPay;
 return $a;
}
function stockWL($a,$k,$delta,$cost,$title,$who,$ref=''){
 $s=$a->stock;while(count($s->lots)<=$k)$s->lots[]=[];$s->lots[$k]??=[];$lots=&$s->lots[$k];$id=++$s->serial;
 $key=$id.'-0';$used=[];
 if($delta<0){
  $need=-$delta;$cost=0;
  while($need>0){
   checkWL(!empty($lots)&&$lots[0]->n>0,'Проверьте складские партии.');
   $lot=$lots[0];$take=min($lot->n,$need);$part=clone $lot;$part->n=$take;$used[]=$part;
   $cost+=$take*$lot->cost;$need-=$take;$lot->n-=$take;if(!$lot->n)array_shift($lots);
  }
  $cost/=-$delta;
 }else $lots[]=(object)['n'=>$delta,'cost'=>$cost,'key'=>$key,'id'=>$id];
 $s->site->on[$k]+=$delta;$at=gmdate('d.m.Y H:i',time()+10800);
 $line=(object)['key'=>$key,'i'=>$k,'n'=>$delta,'res'=>0,'doc'=>$id,'at'=>$at,'who'=>$who,'cost'=>$cost,'used'=>$used,'reason'=>$title,'after'=>$s->site->on[$k]];
 array_unshift($s->ledger,$line);
 array_unshift($s->journal,(object)['id'=>$id,'time'=>moment(),'title'=>$title,'ref'=>$ref,'at'=>$at,'who'=>$who,'warehouse'=>1,'lines'=>[$line]]);
 return $cost;
}
function settleWL($a,$i){
 $f=$a->fin;$d=$a->data;
 $bills=subset($f->bills,fn($b)=>$b->i===$i);
 usort($bills,fn($a,$b)=>[$a->at,$a->id]<=>[$b->at,$b->id]);
 foreach(array_reverse($f->pays) as $p)if($p->i===$i&&$p->status==='ok'&&($p->rest??0)>0)
  foreach($bills as $b){
   $n=min($b->left,$p->rest);if(!$n)continue;
   $p->rest-=$n;$b->left-=$n;$p->parts=(object)$p->parts;$p->parts->{$b->id}=($p->parts->{$b->id}??0)+$n;
  }
 foreach($bills as $b)if(isset($b->o))getWL($d->orders,$b->o->id)->paid=!$b->left;
 $d->debt[$i]=array_sum(array_column($bills,'left'))/100;
}
function finishWL($a,$o,$t,$accepted,$who){
 $d=$a->data;$f=$a->fin;$value=0;
 $o->returned=[];$o->actual=$accepted;
 foreach($o->q as $k=>$n){
  $o->returned[]=$n-$accepted[$k];$value+=$accepted[$k]*round($o->prices[$k]*100);
 }
 $o->s=array_sum($accepted)?4:5;$o->shipDate=moment();$o->deliveredBy=$who;
 if($value){
  $f->bills[]=(object)['id'=>++$f->seq,'o'=>$o,'at'=>moment(),'i'=>$o->i,'n'=>(int)$value,'left'=>(int)$value];
  settleWL($a,$o->i);
 }
 $t->blocked=null;
 foreach($t->ids as $id)if(!in_array(getWL($d->orders,$id)->s,[4,5,12]))return;
 $t->end=moment();$t->phase='done';
}
function assignWL($d,$i,$to){
 checkWL(isset($d->reps[$to])&&$to>0&&isset($d->owners[$i]),'Укажите торгового.');
 if($d->owners[$i]===$to)return;
 foreach($d->reps as $r){
  checkWL($r->active!==$i,'Сначала завершите визит.');
  foreach($r->routes as $k=>$ids)$r->routes[$k]=subset($ids,fn($v)=>$v!==$i);
 }
 $d->owners[$i]=$to;
}
function executeWL($a,$x,$uid,$r,$index,$who){
 cpEnsureWL($a);if(cpExecuteWL($a,$x,$r))return;
 if(payrollExecuteWL($a,$x,$uid,$r,$index,$who))return;
 $d=$a->data;$f=$a->fin;$s=$a->stock;$op=$x['op']??'';$id=$x['id']??-1;$i=$x['i']??-1;
 $admin=$r===5;$office=in_array($r,[5,6]);$lead=in_array($r,[3,5]);$store=in_array($r,[1,5]);$dispatch=in_array($r,[1,3,5]);
 $d->workers??=(object)[];$d->collections??=[];$d->adjustments??=[];$d->receipts??=[];$d->tripHistory??=[];
 $before=moment();$details='';
 if($op==='warehouseNew'){
  checkWL($admin);$name=strWL($x['name'],true);
  $d->depots??=[];
  foreach(['Основной склад',...array_column($d->depots,'name')] as $old)checkWL(mb_strtolower($old)!==mb_strtolower($name),'Склад уже существует.');
  $id=count($d->depots)+1;$details=$name;
  $d->depots[]=(object)['id'=>$id,'name'=>$name,'lots'=>(object)[]];
 }elseif($op==='warehouseMove'){
  checkWL($store&&isset($a->products[$i]));
  $from=numWL($x['from']);$to=numWL($x['to']);$n=numWL($x['n'],1,1000000);
  checkWL($from!==$to,'Выберите разные склады.');
  $src=$from?getWL($d->depots??[],$from):null;$dst=$to?getWL($d->depots??[],$to):null;
  $d->transfers??=[];$id=count($d->transfers)+1;
  $details=($src->name??'Основной склад').' → '.($dst->name??'Основной склад');
  $label='Перемещение № '.$id;
  if(!$src){
   checkWL($s->site->on[$i]-(reserveWL($d)[$i]??0)>=$n,'Недостаточно свободного товара.');
   stockWL($a,$i,-$n,0,$label,$who,$details);$parts=$s->ledger[0]->used;
  }else{
   $queue=$src->lots->$i??[];$parts=[];$left=$n;
   while($left>0){
    checkWL(!empty($queue)&&$queue[0]->n>0,'Недостаточно товара на складе.');
    $lot=clone $queue[0];$lot->n=min($left,$lot->n);$parts[]=$lot;
    $left-=$lot->n;$queue[0]->n-=$lot->n;if(!$queue[0]->n)array_shift($queue);
   }
   $src->lots->$i=$queue;
  }
  foreach($parts as $lot){
   if($dst)$dst->lots->{$i}[]=clone $lot;
   else stockWL($a,$i,$lot->n,$lot->cost,$label,$who,$details);
  }
  array_unshift($d->transfers,(object)compact('id','from','to','i','n','who','before','details'));
 }elseif($op==='rateSet'){
  checkWL($admin&&isset($a->products[$i]));
  $agent=numWL($x['agent'],1);checkWL(isset($d->reps[$agent]));
  $rate=numWL($x['rate']);$d->agentPrices??=(object)[];$d->agentPrices->$agent??=(object)[];
  if($rate)$d->agentPrices->$agent->$i=$rate;else unset($d->agentPrices->$agent->$i);
  $details=$d->reps[$agent]->name.' · '.$a->products[$i]->name.' · '.($rate?$rate/100 .' ₽':'Оптовая');
 }elseif($op==='localBuy'){
  checkWL($admin&&isset($a->products[$i]));
  $p=cpFindWL($a,numWL($x['cp'],1));checkWL($p,'Выберите контрагента.');
  $d->localBuys??=[];$id=count($d->localBuys)+1;
  $n=numWL($x['n'],1,1000000);$cost=numWL($x['cost'],1);$details=cpTitleWL($a,$p);
  $p->supplier=true;
  array_unshift($d->localBuys,(object)['id'=>$id,'counterpartyId'=>$p->id,'supplier'=>$details,'i'=>$i,'n'=>$n,'cost'=>$cost,'received'=>0,'paid'=>0,'at'=>$before,'by'=>$who,'events'=>[]]);
 }elseif(in_array($op,['localReceive','localPay','localOffset','localCancel'],true)){
  $b=getWL($d->localBuys??[],numWL($id,1));checkWL(empty($b->cancel),'Заказ отменён.');
  $details=$b->supplier;$n=0;
  if($op==='localReceive'){
   checkWL($store);$n=numWL($x['n'],1,$b->n-$b->received);
   $doc=receiptWL($a,$b->i,$n,$b->cost/100,$b->supplier,$who,null,null,$b->counterpartyId);
   $doc->localBuy=$id;$b->received+=$n;$details.=' · Приёмка № '.$doc->id;
  }elseif($op==='localCancel'){
   checkWL($admin&&!$b->received&&!$b->paid,'Есть связанные документы.');$b->cancel=true;
  }else{
   checkWL($office);$n=numWL($x['n'],1,$b->received*$b->cost-$b->paid);
   if($op==='localPay'){
    $from=numWL($x['from']);$balance=getWL($f->accounts,$from)->start??0;
    foreach($f->book as $e)$balance+=$e->n*((int)(($e->to??null)===$from)-(int)(($e->from??null)===$from));
    checkWL($balance>=$n,'Недостаточно денег на счёте.');
    array_unshift($f->book,(object)['id'=>++$f->seq,'title'=>'Закупка в ₽ № '.$id.' · '.$details,'category'=>'Закупка товара','localBuy'=>$id,'n'=>$n,'from'=>$from,'to'=>null,'at'=>$before,'author'=>$who]);
    $details.=' · Платёж № '.$f->seq;
   }else{
    $cp=cpFindWL($a,$b->counterpartyId);checkWL($cp&&$cp->shop!==null);
    $i=$cp->shop;settleWL($a,$i);checkWL(round($d->debt[$i]*100)>=$n,'Недостаточно встречного долга.');
    $entry=(object)['id'=>++$f->seq,'at'=>$before,'i'=>$i,'n'=>$n,'rest'=>$n,'parts'=>(object)[],'status'=>'ok','localOffset'=>$id,'author'=>$who];
    array_unshift($f->pays,$entry);settleWL($a,$i);checkWL(!$entry->rest);
    $details.=' · Взаимозачёт № '.$entry->id;
   }
   $b->paid+=$n;
  }
  array_unshift($b->events,(object)compact('op','n','before','who','details'));
 }elseif($op==='employee'){
  checkWL($admin);$name=strWL($x['name'],true);$role=$x['role'];checkWL(in_array($role,[0,1,2,3,6],true)&&mb_strlen($name)<=70);
  foreach([...$d->reps,...array_values((array)$d->workers)] as $p){
   checkWL(mb_strtolower($p->name)!==mb_strtolower($name),'Имя уже используется.');
   checkWL($role!==3||($p->role??0)!==3,'РОП уже есть. Смените код в его карточке.');
  }
  if($role===0){
   $id=count($d->reps);checkWL($id<100);
   $d->reps[]=(object)['name'=>$name,'target'=>0,'active'=>null,'monthPlan'=>0,'routes'=>[[],[]]];
   $staff=100+$id;
  }else{
   $id=10000+count((array)$d->workers);$k=0;$staff=$id;
   if($role===2){$k=count($d->drivers);checkWL($k<100);$d->drivers[]=(object)['name'=>$name,'phone'=>''];$staff=200+$k;}
   $d->workers->$id=(object)['name'=>$name,'role'=>$role,'index'=>$k];
  }
  $f->staff[]=(object)['name'=>$name,'id'=>$staff];assignPin($id,$name,pinValue($x['code']??''));$details=$name;
 }elseif($op==='shop'){
  checkWL($lead);$c=(object)[];
  foreach(['name','phone','whatsapp','district','town','address','coords','comment'] as $k)$c->$k=strWL($x[$k]??'',false);
  $c->status=2;$c->hours=$c->buyer='';
  if($c->coords!==''){
   $z=explode(',',$c->coords);checkWL(count($z)===2&&is_numeric($z[0])&&is_numeric($z[1])&&abs($z[0])<=90&&abs($z[1])<=180,'Координаты вводятся через запятую.');
  }
  if($i===-1){
   $cpId=$x['counterpartyId']??0;$cp=null;
   if($cpId){checkWL($admin&&is_int($cpId));$cp=cpFindWL($a,$cpId);checkWL($cp&&$cp->shop===null&&$cp->supplier,'Выберите поставщика без магазина.');}
   $i=count($a->shops);if($cp){$cp->shop=$i;$cp->buyer=true;}$d->owners[]=0;$d->debt[]=0;$d->tasks[]='';
   $d->crm->$i=(object)['type'=>0,'discount'=>0,'prices'=>(object)[],'tiers'=>(object)[],'brand'=>(object)[],'limit'=>null,'days'=>14,'items'=>[],'cases'=>[]];
   $n=numWL($x['opening']??0,0,10000000000);
   if($n){$f->bills[]=(object)['id'=>++$f->seq,'i'=>$i,'at'=>moment(),'n'=>$n,'left'=>$n,'term'=>14];settleWL($a,$i);}
  }
  checkWL(!isset($a->shops[$i])||cpBuyerWL($a,$i),'Сначала добавьте роль магазина.');
  if(($x['to']??0)!==0)assignWL($d,$i,numWL($x['to'],1));else checkWL($d->owners[$i]===0,'Назначенного торгового нельзя снять здесь.');$p=$d->crm->$i;
  $c->status=$p->contact->status??2;$c->photo=empty($x['photo'])?($p->contact->photo??''):imageWL($x['photo'],'shop',$i);
  $p->contact=$c;$details=$a->shops[$i]=strWL($x['title'],true);
  $a->addr[$i]=implode(', ',[$c->district,$c->town,$c->address]);$a->stops[$i]=[$a->addr[$i],$c->coords];
 }elseif($op==='district'){
  checkWL($lead);$district=strWL($x['district'],true);
  foreach($d->owners as $j=>$prev)if(cpBuyerWL($a,$j)&&($d->crm->$j->contact->district??'')===$district)assignWL($d,$j,numWL($x['to'],1));
  $details=$district.' → '.$d->reps[$x['to']]->name;
 }elseif($op==='product'){
  checkWL($store);
  if($i===-1){
   $i=count($a->products);$a->products[]=(object)['local'=>true,'id'=>10000+$i,'cat'=>'other','kg'=>0,'liters'=>0];
   $s->site->on[]=0;$s->site->bad[]=0;$s->minimum[]=0;$d->rates[]=0;
   $s->pack[]=(object)['i'=>$i,'n'=>1,'c'=>1,'w'=>1,'x'=>10,'y'=>10,'z'=>10,'yuan'=>0];
   foreach($d->orders as $o)foreach(['q','actual','original','returned','prices','rates','costs'] as $k)if(isset($o->$k))$o->{$k}[]=0;
  }
  $p=$a->products[$i];checkWL($p);
  foreach(['sku','brand','category','barcode','desc'] as $k)$p->$k=strWL($x[$k]??'',$k==='sku');
  foreach($a->products as $j=>$v)checkWL($i===$j||($v->sku??'')!==$p->sku,'Артикул уже занят.');
  $details=$p->name=(isset($p->msId)?strWL($x['title'],true):$p->sku.' '.strWL($x['title'],true));$p->price=(numWL($x['price'],1)/100).' ₽';
  if(isset($x['retail']))$p->retailPrice=numWL($x['retail'])/100;$p->wholesaleMissing=false;
  if(!empty($x['photo']))$p->image=imageWL($x['photo'],'product',$i);
 }elseif($op==='receive'){
  checkWL($store&&isset($a->products[$i]));$n=numWL($x['n'],1);$cost=numWL($x['cost'],1)/100;$supplier=strWL($x['supplier']??'');
  $cpId=null;
  if(function_exists('cpSupplierWL')){$cp=cpSupplierWL($a,$x);$supplier=$cp->title;$cpId=$cp->id;}else $supplier=strWL($supplier,true);
  $doc=receiptWL($a,$i,$n,$cost,$supplier,$who,null,null,$cpId);$id=$doc->id;$details=$supplier.' · '.$n;
 }elseif($op==='purchaseReceive'){
  checkWL($store);$details=receivePurchaseWL($a,$x,$who);
 }elseif($op==='adjust'){
  checkWL($store&&isset($a->products[$i])&&in_array($x['kind'],['Брак','Недостача','Излишек'],true));
  $d->adjustments[]=(object)['id'=>count($d->adjustments)+1,'at'=>moment(),'by'=>$who,'i'=>$i,'kind'=>$x['kind'],'n'=>numWL($x['n'],1),'why'=>strWL($x['why'],true)];
 }elseif($op==='adjustDecision'){
  checkWL($admin);$z=getWL($d->adjustments,$id);checkWL(!isset($z->result));$z->result=$x['yes']?'Подтверждено':'Отклонено';
  if($x['yes']){
   $j=$z->i;$n=$z->kind==='Излишек'?$z->n:-$z->n;
   checkWL($s->site->on[$j]+$n>=(reserveWL($d)[$j]??0),'Недостаточно свободного товара.');
   stockWL($a,$j,$n,$a->products[$j]->buy??0,$z->kind,$who,$z->why);$s->journal[0]->adjust=true;
   if($z->kind==='Брак')$s->site->bad[$j]+=$z->n;
  }
 }elseif($op==='targets'){
  checkWL($lead&&$id>0&&isset($d->reps[$id]));
  $d->reps[$id]->target=numWL($x['target']);$d->reps[$id]->monthPlan=numWL($x['plan'],0,10000000000);
  $details=$d->reps[$id]->name.' · '.$x['plan'].' ₽';
 }elseif($op==='route'){
  checkWL($r===0);$ids=$x['ids'];checkWL(is_array($ids)&&count(array_unique($ids))===count($ids));
  foreach($ids as $j)checkWL(is_int($j)&&($d->owners[$j]??-1)===$index);
  $d->reps[$index]->routes[0]=$ids;$d->reps[$index]->routeDay=gmdate('Y-m-d',time()+10800);
 }elseif($op==='visit'){
  checkWL($r===0&&($d->owners[$i]??-1)===$index);$p=$d->reps[$index];$start=$p->active===null;
  checkWL($start||$p->active===$i,'Завершите предыдущий визит.');
  $ordered=false;
  if($start)$p->since=moment();
  else foreach($d->orders as $o)if($o->i===$i&&$o->rep===$index&&$o->created>=($p->since??$before)&&$o->s!==12&&($o->channel??'')==='Визит')$ordered=true;
  $details=$start?'Начало визита':($ordered?'Визит завершён':'Без заказа · '.strWL($x['why']??'',true));
  $p->active=$start?$i:null;
  array_unshift($d->visits,(object)['rep'=>$index,'i'=>$i,'t'=>gmdate('H:i',time()+10800),'at'=>moment(),'text'=>$details,'ordered'=>$ordered,'completed'=>!$start,'duration'=>$start?0:moment()-($p->since??$before)]);
 }elseif(in_array($op,['order','cancel','pick','pack','load','deliver','decision','back'])){
  if($id===-1){
   checkWL($op==='order'&&($lead||$r===0)&&isset($d->owners[$i])&&cpBuyerWL($a,$i)&&$d->owners[$i]>0&&($r!==0||$d->owners[$i]===$index));
   $id=max([0,...array_column($d->orders,'id')])+1;
   $o=(object)['id'=>$id,'i'=>$i,'rep'=>$d->owners[$i],'created'=>moment(),'author'=>$who,'today'=>true,'s'=>0,'events'=>[],'boxes'=>0,'picked'=>[],'mode'=>0,'credit'=>false,'creditDays'=>0,'rates'=>$d->rates];
   $o->channel=$x['channel'];checkWL(in_array($o->channel,['Телефон','WhatsApp','Визит'],true)&&($o->channel!=='Визит'||$r===0&&$d->reps[$index]->active===$i));
   array_unshift($d->orders,$o);
  }else $o=getWL($d->orders,$id);
  $i=$o->i;
  if($op==='order'||$op==='cancel'){
   checkWL(in_array($o->s,[0,11,7,1,6,8,9])&&(in_array($r,[1,3])||$admin&&in_array($o->s,[0,11])||$r===0&&$o->rep===$index&&$d->owners[$i]===$index&&in_array($o->s,[0,11])));
   if($op==='cancel'){
    $o->s=12;foreach($d->trips as $t)$t->ids=subset($t->ids,fn($v)=>$v!==$id);
   }else{
    $q=$x['q'];checkWL(is_array($q)&&array_is_list($q)&&count($q)===count($a->products)&&array_sum($q)>0&&($d->crm->$i->contact->status??2)!==7,'Проверьте магазин и количество.');
    $res=reserveWL($d,$id);
    foreach($q as $j=>$n){
     numWL($n,0,1000000);checkWL(!$n||$n<=($s->site->on[$j]-($res[$j]??0)),'Недостаточно товара · '.$a->products[$j]->name);
     if(empty($o->q[$j])||!isset($o->prices[$j]))
      $o->prices[$j]=isset($d->agentPrices->{$o->rep}->$j)?$d->agentPrices->{$o->rep}->$j/100:(float)str_replace(',','.',preg_replace('/[^0-9.,]/','',$a->products[$j]->price));
     checkWL(!$n||$o->prices[$j]>0,'Укажите оптовую цену · '.$a->products[$j]->name);
    }
    $o->q=$q;$o->s=in_array($o->s,[0,11])?0:7;$o->boxes=0;
   }
  }elseif($op==='pick'){checkWL($store&&in_array($o->s,[0,11]));$o->s=7;}
  elseif($op==='pack'){checkWL($store&&$o->s===7);$o->boxes=numWL($x['boxes'],1);$o->s=1;$o->packedByUid=$uid;$o->packedAt=moment();}
  elseif($op==='back'){
   checkWL($store&&isset($o->returned)&&array_sum($o->returned)>0&&!isset($o->backAt));
   foreach($o->returned as $j=>$n)if($n){stockWL($a,$j,$n,$o->costs[$j],'Возврат № '.$id,$who,'Заказ № '.$id);$s->journal[0]->order=$id;$s->journal[0]->orderKind='back';}
   $o->backAt=moment();
  }else{
   $t=getWL($d->trips,$o->run??-1);checkWL(in_array($id,$t->ids,true));
   if($op==='load'){
    checkWL($store&&$o->s===1);
    foreach($o->q as $j=>$n){$o->costs[$j]=0;if($n){$o->costs[$j]=stockWL($a,$j,-$n,0,'Загрузка № '.$id,$who,'Заказ № '.$id);$s->journal[0]->order=$id;$s->journal[0]->orderKind='load';}}
    $o->s=3;$t->phase='sent';$t->start??=moment();
   }elseif($op==='deliver'){
    checkWL($r===2&&$t->driver===$index&&$o->s===3&&empty($t->blocked));
    $q=$x['q'];checkWL(is_array($q)&&array_is_list($q)&&count($q)===count($o->q));
    foreach($q as $j=>$n)numWL($n,0,$o->q[$j]);
    if($q===$o->q)finishWL($a,$o,$t,$q,$who);
    else{
     $o->request=(object)['q'=>$q,'reason'=>strWL($x['why']??'',true),'by'=>$who];$t->blocked=$id;
    }
   }else{
    checkWL(in_array($r,[1,3])&&($t->blocked??0)===$id&&isset($o->request));
    $details=$o->request->reason.' · '.($x['yes']?'Согласовано':'Отклонено');
    if($x['yes'])finishWL($a,$o,$t,$o->request->q,$o->request->by);
    $t->blocked=null;unset($o->request);
   }
  }
  array_unshift($o->events,gmdate('d.m H:i',time()+10800).' · '.$who.' · '.operationName($op).' '.$details);
 }
 elseif($op==='trip'||$op==='move'){
  if($id===-1){
   checkWL($dispatch&&$op==='trip');$id=max([0,...array_column($d->trips,'id')])+1;
   $t=(object)['id'=>$id,'date'=>moment(),'start'=>null,'end'=>null,'ids'=>[],'phase'=>'plan','truck'=>0];
   $d->trips[]=$t;
  }else $t=getWL($d->trips,$id);
  checkWL(empty($t->end)&&empty($t->blocked),'Рейс завершён или ожидает согласования.');
  $ids=$x['ids'];checkWL(is_array($ids)&&array_is_list($ids)&&count(array_unique($ids))===count($ids));
  $old=$t->ids;
  if($op==='move'){
   checkWL(($dispatch||$r===2&&$t->driver===$index)&&!array_diff($ids,$old)&&!array_diff($old,$ids));
   foreach($ids as $v)checkWL(is_int($v));
  }else{
   checkWL($dispatch&&isset($d->drivers[$x['driver']]));
   $t->driver=numWL($x['driver']);$t->name=strWL($x['name'],true);
   foreach(array_diff($old,$ids) as $v){
    $o=getWL($d->orders,$v);checkWL(in_array($o->s,[0,1,7,12]),'Нельзя снять загруженный заказ.');unset($o->run);
   }
   foreach($ids as $v){
    $o=getWL($d->orders,$v);checkWL(in_array($v,$old,true)||empty($o->run)&&in_array($o->s,[0,1,7]));
    $o->run=$id;
   }
  }
  $t->ids=$ids;$details=$t->name.' · '.$d->drivers[$t->driver]->name.' · '.implode(' → ',$ids);
  array_unshift($d->tripHistory,(object)['id'=>$id,'at'=>moment(),'who'=>$who,'text'=>$details]);
 }elseif($op==='cash'){
  checkWL($r===0&&($d->owners[$i]??-1)===$index||$r===2&&count(subset($d->trips,fn($t)=>$t->driver===$index&&count(subset($d->orders,fn($o)=>$o->i===$i&&in_array($o->id,$t->ids,true)&&in_array($o->s,[3,4]))))));
  $n=numWL($x['n'],1,10000000000);$id=count($d->collections)+1;
  array_unshift($d->collections,(object)['id'=>$id,'uid'=>$uid,'who'=>$who,'i'=>$i,'n'=>$n,'at'=>moment(),'state'=>'wait']);
 }elseif($op==='confirmCash'){
  checkWL($office);$p=getWL($d->collections,$id);checkWL($p->state==='wait');$i=$p->i;
  $p->state=$x['yes']?'ok':'no';$p->checked=$who;$p->checkedAt=moment();
  if($x['yes']){
   $to=numWL($x['to']);getWL($f->accounts,$to);
   $pid=++$f->seq;$entry=++$f->seq;$p->payment=$pid;
   array_unshift($f->pays,(object)['id'=>$pid,'i'=>$i,'n'=>$p->n,'rest'=>$p->n,'parts'=>(object)[],'author'=>$p->who,'status'=>'ok','at'=>moment(),'checked'=>$who,'entry'=>$entry,'to'=>$to,'order'=>0,'note'=>'Сдача № '.$id]);
   array_unshift($f->book,(object)['id'=>$entry,'title'=>'Платёж № '.$pid,'n'=>$p->n,'from'=>null,'to'=>$to,'at'=>moment(),'author'=>$who,'i'=>$i,'payment'=>$pid]);
   settleWL($a,$i);
  }
  $details=$p->who.' · '.($p->n/100).' ₽ · '.$p->state;
 }elseif($op==='account'){
  checkWL($office&&count($f->accounts)<100);
  $f->accounts[]=(object)['id'=>count($f->accounts),'title'=>strWL($x['name'],true),'kind'=>'Наличные','start'=>0];
 }elseif($op==='income'){
  checkWL($office);$to=numWL($x['to']);getWL($f->accounts,$to);
  array_unshift($f->book,(object)['id'=>++$f->seq,'title'=>strWL($x['name'],true),'n'=>numWL($x['n'],1,10000000000),'from'=>null,'to'=>$to,'at'=>moment(),'author'=>$who]);
 }else reject('Неизвестная операция.');
 $d->changes??=[];
 array_unshift($d->changes,(object)['at'=>$before,'by'=>$who,'op'=>operationName($op),'id'=>$id,'shop'=>$i,'details'=>$details]);
}
function operationName($op){
 return ['warehouseNew'=>'Новый склад','warehouseMove'=>'Перемещение','rateSet'=>'Цена торгового','localBuy'=>'Заказ поставщику в ₽','localReceive'=>'Приёмка в ₽','localPay'=>'Оплата поставщику','localOffset'=>'Взаимозачёт','localCancel'=>'Отмена закупки','targets'=>'План продаж','employee'=>'Добавлен сотрудник','shop'=>'Карточка магазина','district'=>'Назначение района','product'=>'Карточка товара','receive'=>'Приёмка','purchaseReceive'=>'Приёмка закупки','adjust'=>'Расхождение','adjustDecision'=>'Решение по расхождению','visit'=>'Визит','route'=>'План дня','order'=>'Заказ','cancel'=>'Отмена','pick'=>'Сборка','pack'=>'Собрано','load'=>'Погрузка','deliver'=>'Доставка','decision'=>'Решение по отказу','back'=>'Возврат на склад','trip'=>'Рейс','move'=>'Изменён маршрут','cash'=>'Получены деньги','confirmCash'=>'Проверка сдачи','account'=>'Новая касса','income'=>'Доход'][$op]??$op;
}
