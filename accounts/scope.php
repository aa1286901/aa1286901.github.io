<?php
declare(strict_types=1);
if(!defined('WL'))exit;
function subset(array $items, callable $predicate):array{
 return array_values(array_filter($items,$predicate));
}
function projectRep($a,$id){
 if(!isset($a->data->reps[$id]))reject('Доступ закрыт.',403);
 $d=$a->data;$f=$a->fin;$emp=100+$id;
 $owns=fn($i)=>is_int($i)&&($d->owners[$i]??-1)===$id;
 $mine=fn($x)=>$owns($x->i??null);
 foreach($d->owners as $i=>$who)if(!$owns($i)){
  $d->owners[$i]=-1;$a->shops[$i]=$a->addr[$i]=$d->tasks[$i]='';$a->stops[$i]=['',''];$d->debt[$i]=0;
  unset($d->crm->{$i});
 }
 foreach($d->reps as $k=>$p)if($id!==$k)$d->reps[$k]=(object)['name'=>'','routes'=>[[],[]],'active'=>null,'target'=>0,'monthPlan'=>0];
 foreach(['team','drivers','cars','cash','trips','audit','payments','sourceIds'] as $k)$d->$k=[];
 foreach(['orders','visits'] as $k)$d->$k=subset($d->$k,fn($x)=>$mine($x)&&$x->rep===$id);
 foreach(['requests','history','returns','exceptions'] as $k)$d->sales->$k=subset($d->sales->$k,$mine);
 foreach(['docs','ledger','journal','lots','turnover'] as $k)$a->stock->$k=[];
 $a->stock->stocktake=null;
 foreach($a->stock->pack as $p)$p->yuan=0;
 $f->staff=subset($f->staff,fn($x)=>$x->id===$emp);
 $f->book=subset($f->book,fn($x)=>$x->from===$emp||$x->to===$emp);
 $f->bags=subset($f->bags,fn($x)=>$x->emp===$emp);
 foreach(['bills','pays'] as $k)$f->$k=subset($f->$k,$mine);
 foreach(['dues','slips','expenses'] as $k)$f->$k=[];
 $f->terms=(object)[];
 foreach($f->accounts as $x)$x->start=0;
 return $a;
}
function ensure($ok){if(!$ok)reject('Недопустимое изменение для торгового.',403);}
function cleanInput($v){
 if(is_string($v))ensure(!preg_match('/[<>\x00]/',$v));
 if(is_array($v)||is_object($v))foreach($v as $k=>$val){
  ensure(!in_array($k,['__proto__','constructor','prototype'],true));cleanInput($val);
 }
}
function mergeRep($a,$b,$id){
 $d=$a->data;$n=$b->data;$f=$a->fin;$emp=100+$id;
 ensure(isset($d->reps[$id]));
 $owns=fn($i)=>is_int($i)&&($d->owners[$i]??-1)===$id;
 ensure(count($n->orders)===count(subset($d->orders,fn($x)=>$owns($x->i)&&$x->rep===$id)));
 foreach($d->owners as $i=>$who)if($owns($i)){
  $list=$n->crm->{$i}->items;ensure(is_array($list));cleanInput($list);
  $d->crm->{$i}->items=$list;
  $d->tasks[$i]=strWL($n->tasks[$i]);
 }
 $d->sales->seq=max($d->sales->seq,numWL($n->sales->seq));
 return $a;
}
