<?php
declare(strict_types=1);
if(!defined('WL'))exit;

// The warehouse gets only the expected quantities, not purchasing costs or payments.
function purchaseQueueWL($a): array{
 $out=[];
 foreach(($a->stock->docs??[]) as $b){
  if(empty($b->sent)||!empty($b->done)||!empty($b->cancel))continue;
  $lines=[];
  foreach($b->lines as $l)$lines[]=(object)['i'=>$l->i,'n'=>$l->n,'left'=>max(0,$l->n-($l->good??0)-($l->bad??0))];
  if(array_sum(array_column($lines,'left'))) $out[]=(object)['id'=>$b->id,'supplier'=>$b->supplier,'eta'=>$b->eta??'','counterpartyId'=>$b->counterpartyId??null,'lines'=>$lines];
 }
 return $out;
}
// Same planned landed-unit cost and mixed-box allocation as Stock.calc.
// Reject malformed older documents rather than silently making up a cost.
function purchaseCostsWL($b,$pack): array{
 checkWL(!empty($b->lines)&&is_array($b->lines)&&is_numeric($b->rate)&&$b->rate>0,'Проверьте условия закупки.');
 $method=$b->method??0;
 checkWL(is_int($method)&&$method>=0&&$method<=3&&is_numeric($b->freight)&&$b->freight>=0&&is_numeric($b->extra)&&$b->extra>=0,'Проверьте расходы закупки.');
 $lines=$b->lines;$roots=[];$shares=[];$bases=[];
 foreach($lines as $j=>$l){
  checkWL(is_int($l->i)&&isset($pack[$l->i])&&is_int($l->n)&&$l->n>0&&is_numeric($l->yuan)&&$l->yuan>0,'Проверьте позицию закупки.');
  if(!empty($l->parent)){
   $root=null;
   foreach($lines as $k=>$p)if(empty($p->parent)&&($p->key??null)===$l->parent){$root=$k;break;}
   checkWL($root!==null,'Проверьте смешанную упаковку.');
   $roots[$j]=$root;
  }else $roots[$j]=$j;
  $shares[$j]=!empty($l->share)?(float)$l->share:$l->n*(($pack[$l->i]->w??0)?:1)/(($pack[$l->i]->c??0)?:1);
  checkWL(is_finite($shares[$j])&&$shares[$j]>0,'Проверьте вес упаковки.');
  $bases[$j]=$l->n*$l->yuan*$b->rate;
 }
 $factors=[];
 foreach($lines as $j=>$l){
  $root=$roots[$j];$p=$lines[$root];$totalShare=0;
  foreach($roots as $k=>$r)if($r===$root)$totalShare+=$shares[$k];
  $part=$shares[$j]/$totalShare;
  if($method===0||$method===1){
   checkWL(is_numeric($p->c??null)&&$p->c>0,'Проверьте вместимость коробки.');
   $boxes=ceil($p->n/$p->c);
   if($method===0)checkWL(is_numeric($p->w??null)&&$p->w>0,'Проверьте вес коробки.');
   else foreach(['x','y','z'] as $k)checkWL(is_numeric($p->$k??null)&&$p->$k>0,'Проверьте размеры коробки.');
  }
  $factors[$j]=match($method){0=>$boxes*$p->w*$part,1=>$boxes*$p->x*$p->y*$p->z/1000000*$part,2=>$bases[$j],3=>$l->n};
 }
 $factorSum=array_sum($factors);
 checkWL(is_finite($factorSum)&&$factorSum>0,'Проверьте распределение расходов.');
 $costs=[];
 foreach($lines as $j=>$l){
  $cost=($bases[$j]+($b->freight+$b->extra)*$factors[$j]/$factorSum)/$l->n;
  checkWL(is_finite($cost)&&$cost>0,'Проверьте себестоимость закупки.');$costs[]=$cost;
 }
 return $costs;
}
function receiptWL($a,$i,$n,$cost,$supplier,$who,$purchase=null,$line=null,$counterpartyId=null){
 $d=$a->data;$id=max([0,...array_column($d->receipts,'id')])+1;
 $doc=(object)['id'=>$id,'at'=>moment(),'by'=>$who,'supplier'=>$supplier,'i'=>$i,'cost'=>$cost,'n'=>$n];
 if($counterpartyId!==null)$doc->counterpartyId=$counterpartyId;
 if($purchase!==null){$doc->purchase=$purchase;$doc->purchaseLine=$line;}
 $a->products[$i]->buy=$cost;
 stockWL($a,$i,$n,$cost,'Приёмка № '.$id,$who,$purchase===null?$supplier:'Заказ поставщику № '.$purchase);
 $v=$a->stock->journal[0];$doc->stockDoc=$v->id;$v->receipt=$id;
 if($purchase!==null){$v->buy=$purchase;$v->lines[0]->index=$line;}
 array_unshift($d->receipts,$doc);
 return $doc;
}
function receivePurchaseWL($a,$x,$who){
 $id=numWL($x['id'],1);$b=getWL($a->stock->docs,$id);
 checkWL(!empty($b->sent)&&empty($b->done)&&empty($b->cancel),'Поставка не ожидается или уже закрыта.');
 $q=$x['q']??null;
 checkWL(is_array($q)&&array_is_list($q)&&count($q)===count($b->lines),'Проверьте количество позиций.');
 foreach($q as $j=>$n){
  $l=$b->lines[$j];checkWL(isset($a->products[$l->i]));
  numWL($n,0,max(0,$l->n-($l->good??0)-($l->bad??0)));
 }
 checkWL(array_sum($q)>0,'Укажите полученное количество.');
 $costs=purchaseCostsWL($b,$a->stock->pack);
 // Existing manual receipts are left unchanged; selected purchase provides the authoritative supplier snapshot.
 $supplier=strWL($b->supplier,true);$cpId=$b->counterpartyId??null;
 if(function_exists('cpSupplierWL')){
  $cp=cpSupplierWL($a,$cpId===null?['supplier'=>$supplier]:['supplier'=>$supplier,'counterpartyId'=>$cpId]);
  $cpId=$b->counterpartyId=$cp->id;
 }
 foreach($q as $j=>$n){
  if(!$n)continue;
  $l=$b->lines[$j];$l->good=($l->good??0)+$n;$l->bad??=0;
  receiptWL($a,$l->i,$n,$costs[$j],$supplier,$who,$id,$j,$cpId);
 }
 $b->done=true;
 foreach($b->lines as $l)if(($l->good??0)+($l->bad??0)<$l->n)$b->done=false;
 $b->partial=!$b->done;
 $b->history??=[];
 array_unshift($b->history,(object)['at'=>gmdate('d.m.Y H:i',time()+10800),'who'=>$who,'t'=>$b->done?'Принято':'Частично принято','lines'=>array_map(fn($l)=>clone $l,$b->lines),'supplier'=>$supplier,'rate'=>$b->rate,'extra'=>$b->extra,'freight'=>$b->freight,'method'=>$b->method,'eta'=>$b->eta??'']);
 return $supplier.' · '.array_sum($q).' шт.';
}
// Reconstruct only links actually present in older journal rows.
function attachOrderDocumentsWL($a){
 $links=[];
 foreach(($a->stock->journal??[]) as $v){
  $id=$v->order??null;$kind=$v->orderKind??null;
  if($id===null && preg_match('/^(Загрузка|Возврат) № (\d+)$/u',$v->title??'',$m)){$id=(int)$m[2];$kind=$m[1]==='Загрузка'?'load':'back';}
  if($id===null||!in_array($kind,['load','back'],true))continue;
  $links[$id][]=(object)['id'=>$v->id,'kind'=>$kind];
 }
 foreach($a->data->orders as $o)$o->stockDocuments=$links[$o->id]??[];
}
