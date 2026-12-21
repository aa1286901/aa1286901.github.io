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
 $p=$n->reps[$id];ensure($p->active===null||$owns($p->active));
 $d->reps[$id]->active=$p->active;
 foreach($p->routes as $route)foreach($route as $i)ensure($owns($i));
 ensure(count($p->routes)===2);
 $d->reps[$id]->routes=$p->routes;
 foreach($d->owners as $i=>$who)if($owns($i)){
  foreach(['items','cases'] as $k){
   $list=$n->crm->{$i}->$k;ensure(is_array($list));cleanInput($list);
   $d->crm->{$i}->$k=$list;
  }
  $d->tasks[$i]=$n->tasks[$i];
 }
 foreach(['orders','visits'] as $key){
  $old=subset($d->$key,fn($x)=>$owns($x->i)&&$x->rep===$id);
  $delta=count($n->$key)-count($old);ensure($delta>=0);
  $extra=array_slice($n->$key,0,$delta);
  foreach(array_reverse($extra) as $x){
   ensure($owns($x->i)&&$x->rep===$id);cleanInput($x);
   if($key==='orders'){
    ensure($x->id===max([0,...array_column($d->orders,'id')])+1&&$x->s===11);
    ensure(count($x->q)===count($a->products)&&count($x->prices)===count($x->q)&&array_sum($x->q)>0);
    foreach($x->q as $j=>$q)ensure(is_int($q)&&$q>=0&&$q<=1000000&&is_numeric($x->prices[$j])&&$x->prices[$j]>=0);
    $x=(object)array_intersect_key((array)$x,array_flip(['id','i','rep','today','created','rates','prices','credit','mode','exception','creditDays','q','s','events']));
    $x->picked=[];$x->boxes=0;
   }
   array_unshift($d->$key,$x);
  }
 }
 $sales=$d->sales;
 if($n->sales->seq>$sales->seq){
  ensure(is_int($n->sales->seq)&&$n->sales->seq<$sales->seq+10000);
  foreach($n->sales->requests as $x)if($x->id>$sales->seq){
   ensure($owns($x->i)&&$x->rep===$id&&$x->status===0);cleanInput($x);array_unshift($sales->requests,$x);
  }
  $sales->seq=$n->sales->seq;
 }
 // Only accept new receipts for assigned shops. Ledger entries are generated here.
 $prev=$f->seq;
 foreach(array_reverse($b->fin->pays) as $x)if($x->id>$prev){
  ensure($x->id===++$f->seq&&$owns($x->i)&&$x->worker===$emp&&is_int($x->n)&&$x->n>0&&$x->n<=1000000000000);
  ensure($x->to===$emp||in_array($x->to,array_column(subset($f->accounts,fn($z)=>$z->kind!=='Наличные'),'id'),true));
  cleanInput($x);
  $x=(object)array_intersect_key((array)$x,array_flip(['id','i','n','to','at','note','order','worker']));
  $x->author=$d->reps[$id]->name;$x->status='wait';
  array_unshift($f->pays,$x);
  if($x->to===$emp){
   $x->status='ok';$x->entry=++$f->seq;$x->checked=$x->author;
   array_unshift($f->book,(object)['id'=>$x->entry,'title'=>'Платёж № '.$x->id,'n'=>$x->n,'from'=>null,'to'=>$emp,'at'=>$x->at,'author'=>$x->author,'payment'=>$x->id,'i'=>$x->i]);
   $x->parts=(object)[];$x->rest=$x->n;
   $bills=subset($f->bills,fn($z)=>$z->i===$x->i);
   usort($bills,fn($l,$r)=>[$l->at,$l->id]<=>[$r->at,$r->id]);
   foreach($bills as $bill){
    $use=min($bill->left,$x->rest);if(!$use)continue;
    $bill->left-=$use;$x->rest-=$use;$x->parts->{$bill->id}=$use;
    if(isset($bill->o))foreach($d->orders as $o)if($o->id===$bill->o->id)$o->paid=!$bill->left;
   }
   $d->debt[$x->i]=array_sum(array_column($bills,'left'))/100;
  }
 }
 foreach($b->fin->bags as $bag)if($bag->id>$prev){
  $balance=0;foreach($f->book as $e)$balance+=($e->to===$emp?$e->n:0)-($e->from===$emp?$e->n:0);
  ensure($balance>0&&$bag->emp===$emp&&$bag->id===++$f->seq&&$bag->n===$balance&&$bag->state==='wait');
  foreach($f->bags as $z)ensure($z->emp!==$emp||$z->state!=='wait');
  array_unshift($f->bags,(object)['emp'=>$emp,'n'=>$balance,'id'=>$bag->id,'at'=>$bag->at,'state'=>'wait']);
  foreach($f->pays as $x)if($x->to===$emp&&$x->status==='ok'&&empty($x->bag))$x->bag=$bag->id;
 }
 return $a;
}
