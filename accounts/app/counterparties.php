<?php
declare(strict_types=1);
if(!defined('WL'))exit;

// Stable links to the original shop index and supply documents. Legacy supplier
// labels have no IDs: retain exact historical labels separately from buyers;
// never match or merge records merely because two names look alike.
function cpNewWL($a,?int $shop,bool $supplier,string $title='',array $contact=[]):object {
 $d=$a->data;$d->counterparties??=[];
 $id=max([0,...array_column($d->counterparties,'id')])+1;
 $p=(object)['id'=>$id,'shop'=>$shop,'buyer'=>$shop!==null,'supplier'=>$supplier,'title'=>$title,'contact'=>(object)$contact];
 $d->counterparties[]=$p;return $p;
}
function cpFindWL($a,int $id):?object {
 foreach($a->data->counterparties??[] as $p)if($p->id===$id&&!isset($p->mergedInto))return $p;
 return null;
}
function cpByShopWL($a,int $i):?object {
 foreach($a->data->counterparties??[] as $p)if($p->shop===$i&&!isset($p->mergedInto))return $p;
 return null;
}
function cpLegacySupplierWL($a,string $label):object {
 foreach($a->data->counterparties??[] as $p)
  if(($p->legacyLabel??null)===$label){
   if(isset($p->mergedInto)){$target=cpFindWL($a,$p->mergedInto);if($target)return $target;}
   elseif($p->supplier)return $p;
  }
 $p=cpNewWL($a,null,true,$label);$p->legacyLabel=$label;return $p;
}
function cpBuyerWL($a,int $i):bool {
 $p=cpByShopWL($a,$i);return $p?($p->buyer??true):!empty($a->shops[$i]);
}
function cpTitleWL($a,$p):string {
 return $p->shop!==null?($a->shops[$p->shop]??$p->title):$p->title;
}
function cpEnsureWL($a):void {
 if(!$a)return;
 $d=$a->data;$d->counterparties??=[];
 foreach($d->counterparties as $p)$p->buyer??=$p->shop!==null;
 foreach($a->shops??[] as $i=>$name)if($name!==''){
  $p=cpByShopWL($a,$i)??cpNewWL($a,$i,false,$name);
  $p->title=$name;
 }
 foreach([$a->stock->docs??[],$d->receipts??[],$d->localBuys??[]] as $docs)foreach($docs as $doc){
  $label=$doc->supplier??'';
  if(!is_string($label)||trim($label)==='')continue;
  $p=is_int($doc->counterpartyId??null)?cpFindWL($a,$doc->counterpartyId):null;
  if(!$p||!$p->supplier)$doc->counterpartyId=cpLegacySupplierWL($a,$label)->id;
 }
}
function cpSupplierWL($a,array $x):object {
 cpEnsureWL($a);
 $id=$x['counterpartyId']??0;
 if($id!==0){
  checkWL(is_int($id)&&$id>0,'Выберите поставщика.');
  $p=cpFindWL($a,$id);checkWL($p&&$p->supplier,'Поставщик не найден.');
 }else{
  $title=strWL($x['supplier']??'',true);
  // Free-text a new supplier, not a fuzzy match to existing counterparties.
  $p=cpNewWL($a,null,true,$title);
 }
 return (object)['id'=>$p->id,'title'=>cpTitleWL($a,$p)];
}
function cpExecuteWL($a,array $x,int $r):bool {
 $op=$x['op']??'';
 if(!in_array($op,['counterparty','counterpartyLink','counterpartyRole'],true))return false;
 checkWL($r===5,'Только владелец изменяет роли контрагентов.');
 cpEnsureWL($a);
 $d=$a->data;
 if($op==='counterpartyRole'){
  $p=cpFindWL($a,numWL($x['id']??0,1));$buyer=$x['buyer']??null;
  checkWL($p&&$p->shop!==null&&$p->supplier&&is_bool($buyer),'Выберите контрагента с ролью поставщика.');
  $i=$p->shop;
  if(!$buyer){
   checkWL(($d->owners[$i]??0)===0&&($d->debt[$i]??0)==0&&empty($d->tasks[$i]),'Сначала завершите работу с магазином и снимите назначение.');
   foreach([$d->orders??[],$d->visits??[],$d->collections??[],$a->fin->bills??[],$a->fin->pays??[],$a->fin->book??[],$d->sales->requests??[],$d->sales->history??[],$d->sales->returns??[],$d->sales->exceptions??[]] as $rows)
    foreach($rows as $x)checkWL(($x->i??-1)!==$i,'Магазин уже имеет историю операций. Сохраните обе роли.');
   foreach($d->reps as $rep){checkWL(($rep->active??null)!==$i,'Сначала завершите визит.');foreach($rep->routes??[] as $ids)checkWL(!in_array($i,$ids,true),'Магазин есть в маршруте.');}
   $c=$d->crm->{$i}??null;checkWL(empty($c->items)&&empty($c->cases),'Есть история взаимодействий.');
  }
  $p->buyer=$buyer;$details=cpTitleWL($a,$p).' · '.($buyer?'Магазин и поставщик':'Только поставщик');
 }elseif($op==='counterpartyLink'){
  $from=cpFindWL($a,numWL($x['source']??0,1));$to=cpFindWL($a,numWL($x['target']??0,1));
  checkWL($from&&$to&&$from->supplier&&$from->shop===null&&$to->shop!==null&&$to->buyer&&$from!==$to,'Выберите поставщика и магазин.');
  // Explicit owner action only. Keep the legacy source and every document's
  // original number, label and amount; never reassign shop indexes.
  $to->supplier=true;
  foreach([$a->stock->docs??[],$d->receipts??[],$d->localBuys??[]] as $docs)foreach($docs as $doc)
   if(($doc->counterpartyId??null)===$from->id)$doc->counterpartyId=$to->id;
  if(empty((array)$to->contact))$to->contact=clone $from->contact;
  foreach($d->counterparties as $p)if(($p->mergedInto??null)===$from->id)$p->mergedInto=$to->id;
  $from->mergedInto=$to->id;
  $details=cpTitleWL($a,$from).' → '.cpTitleWL($a,$to);
 }else{
  $id=numWL($x['id']??0);$p=$id?cpFindWL($a,$id):null;
  checkWL(!$id||$p,'Контрагент не найден.');
  if(!$p)$p=cpNewWL($a,null,true,strWL($x['title']??'',true));
  if($p->shop===null)$p->title=strWL($x['title']??'',true);
  $p->supplier=true;
  foreach(['name','phone','whatsapp','address','comment'] as $k){
   $p->contact->$k=strWL($x[$k]??'');
   if($p->shop!==null&&isset($d->crm->{$p->shop}->contact))$d->crm->{$p->shop}->contact->$k=$p->contact->$k;
  }
  if($p->shop!==null&&isset($d->crm->{$p->shop}->contact)){
   $i=$p->shop;$c=$d->crm->{$i}->contact;
   $a->addr[$i]=implode(', ',array_filter([$c->district??'',$c->town??'',$c->address]));
   $a->stops[$i]=[$a->addr[$i],$c->coords??''];
  }
  $details=cpTitleWL($a,$p);
 }
 $d->changes??=[];array_unshift($d->changes,(object)['at'=>moment(),'by'=>'Владелец','op'=>$op==='counterpartyLink'?'Объединены контрагенты':'Карточка контрагента','details'=>$details]);
 return true;
}
function cpScopeWL($a,int $role):void {
 // Buyers-only roles already get the correctly scoped original shops array.
 // Do not export supplier flags, identities or history to them.
 if(!in_array($role,[1,3,5,6],true)){
  foreach($a->data->counterparties??[] as $p)if($p->shop!==null&&!$p->buyer){
   $i=$p->shop;$a->shops[$i]=$a->addr[$i]=$a->data->tasks[$i]='';$a->stops[$i]=['',''];$a->data->debt[$i]=0;unset($a->data->crm->{$i});
  }
  unset($a->data->counterparties);return;
 }
 $a->data->counterparties=subset($a->data->counterparties??[],fn($p)=>!isset($p->mergedInto));
 if($role===1||$role===3)foreach($a->data->counterparties as $p){unset($p->legacyLabel);unset($p->mergedInto);}
}
