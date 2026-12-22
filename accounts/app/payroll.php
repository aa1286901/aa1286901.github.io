<?php
declare(strict_types=1);
if(!defined('WL'))exit;

// Pay is based on stable employee IDs, never a name match. The legacy finance
// slips and linked ledger entries remain the canonical obligation and cash records.
function payrollWorkerRoleWL($d,int $worker): int {
 if($worker>=100&&$worker<200&&$worker!==100&&isset($d->reps[$worker-100]))return 0;
 if($worker>=200&&$worker<300&&isset($d->drivers[$worker-200]))return 2;
 if($worker>=300&&$worker<400)return 4; // legacy directory assemblers (manual only)
 if(isset($d->workers->{$worker}))return (int)$d->workers->{$worker}->role;
 return -1;
}
function payrollIdWL(int $uid,int $role,int $index): int {
 return $uid<0?-1:($role===0?100+$uid:($role===2?200+$index:$uid));
}
function payrollMonthWL($at): string {
 return gmdate('Y-m',(int)floor((int)$at/1000)+10800);
}
function payrollPeriodWL($value): string {
 checkWL(is_string($value)&&preg_match('/^20\d\d-(0[1-9]|1[0-2])$/D',$value)&&$value<=payrollMonthWL(moment()),'Укажите прошедший или текущий месяц.');
 return $value;
}
function payrollTermsWL($d,int $id): object {
 return $d->payrollTerms->{$id}??(object)['salary'=>0,'salesBp'=>0,'productBonus'=>payrollWorkerRoleWL($d,$id)===0,'piece'=>0,'metric'=>'none'];
}
function payrollEarnedWL($s): int {return (int)$s->salary+(int)$s->premium+(int)$s->kpi;}
function payrollWorkerWL($f,int $id): object {
 return getWL($f->staff,$id);
}
function payrollSlipWL($f,int $id,string $month): ?object {
 foreach($f->slips??[] as $s)if($s->worker===$id&&$s->month===$month)return $s;
 return null;
}
function payrollMetricsWL($a,int $id,string $month,object $t): object {
 $d=$a->data;$role=payrollWorkerRoleWL($d,$id);$revenue=0;$productBonus=0;$orders=0;$trips=0;$packed=0;$delivered=0;
 $tripIds=[];
 foreach($d->trips??[] as $trip)if($role===2&&($trip->driver??-1)===$id-200){
  $tripIds[$trip->id]=true;
  if(!empty($trip->end)&&payrollMonthWL($trip->end)===$month){$trips++;}
 }
 foreach($d->orders??[] as $o){
  $ownsRep=$role===0&&($o->rep??-1)===$id-100;
  $ownsPack=$role===1&&($o->packedByUid??-1)===$id;
  $ownsDrive=$role===2&&isset($tripIds[$o->run??-1]);
  if($ownsPack&&!empty($o->packedAt)&&payrollMonthWL($o->packedAt)===$month&&!in_array($o->s,[5,12],true))$packed++;
  if(($o->s??-1)!==4||empty($o->shipDate)||payrollMonthWL($o->shipDate)!==$month)continue;
  if($ownsDrive)$delivered++;
  if(!($ownsRep||$ownsPack||$ownsDrive)||empty($o->paid))continue;
  if($ownsRep)$orders++;
  foreach($o->q as $k=>$qty){
   $qty=max(0,$qty-($o->returned[$k]??0));$line=$qty*(int)round(100*($o->prices[$k]??0));
   $revenue+=$line;
   if($ownsRep&&!empty($t->productBonus))$productBonus+=(int)round($line*($o->rates[$k]??0)/100);
  }
 }
 $units=match($t->metric??'none'){'paidOrders'=>$orders,'packed'=>$packed,'trips'=>$trips,'deliveries'=>$delivered,default=>0};
 $commission=(int)round($revenue*($t->salesBp??0)/10000);
 $piece=(int)($t->piece??0)*$units;
 return (object)['revenue'=>$revenue,'product'=>$productBonus,'commission'=>$commission,'piece'=>$piece,'units'=>$units,'total'=>$productBonus+$commission+$piece];
}
function payrollViewWL($a,int $uid,int $role,int $index): ?object {
 if($uid<=0)return null;
 $id=payrollIdWL($uid,$role,$index);$f=$a->fin;
 foreach($f->staff??[] as $w)if($w->id===$id){
  $slips=subset($f->slips??[],fn($s)=>$s->worker===$id);
  $ids=array_column($slips,'id');
  $payments=subset($f->book??[],fn($e)=>isset($e->slip)&&in_array($e->slip,$ids,true));
  // Do not leak other staff, internal bank details or company cash balances.
  $payments=array_map(fn($e)=>(object)['id'=>$e->id,'slip'=>$e->slip,'at'=>$e->at,'n'=>$e->n],$payments);
  return (object)['worker'=>$id,'terms'=>payrollTermsWL($a->data,$id),'slips'=>$slips,'payments'=>$payments];
 }
 return null;
}
// Payroll may only change via authoritative operations. Generic client snapshots
// still save the existing unrelated finance data, but cannot alter these records.
function payrollProtectWL($a,$b): void {
 if(!$a||!$a->fin)return;
 $old=$a->fin;$new=$b->fin;
 checkWL(is_int($new->seq??null)&&$new->seq>=($old->seq??0),'Номер документа устарел.');
 checkWL(($old->slips??[])==($new->slips??[]),'Начисления меняются только через раздел зарплаты.');
 $linked=fn($book)=>subset($book??[],fn($e)=>isset($e->slip));
 checkWL($linked($old->book)==$linked($new->book),'Выплаты меняются только через раздел зарплаты.');
 checkWL(($a->data->payrollTerms??(object)[])==($b->data->payrollTerms??(object)[]),'Условия зарплаты меняются только в карточке сотрудника.');
 unset($b->data->payrollSelf);
}
function payrollExecuteWL($a,array $x,int $uid,int $r,int $index,string $who): bool {
 $op=$x['op']??'';
 if(!in_array($op,['payrollTerms','payrollAccrue','payrollPay'],true))return false;
 checkWL(in_array($r,[5,6],true));
 $d=$a->data;$f=$a->fin;$id=numWL($x['worker']??-1,1);$w=payrollWorkerWL($f,$id);
 $role=payrollWorkerRoleWL($d,$id);$now=moment();
 $f->slips??=[];$d->payrollTerms??=(object)[];
 if($op==='payrollTerms'){
  checkWL($r===5,'Условия зарплаты задаёт владелец.');
  $metric=$x['metric']??'none';
  $allowed=match($role){0=>['none','paidOrders'],1=>['none','packed'],2=>['none','trips','deliveries'],default=>['none']};
  checkWL(in_array($metric,$allowed,true),'Показатель недоступен для этой роли.');
  $bp=numWL($x['salesBp']??-1,0,10000);
  checkWL(!$bp||in_array($role,[0,1,2],true),'Для этой роли процент по документам не рассчитывается.');
  $product=($x['productBonus']??false)===true;
  checkWL(!$product||$role===0,'Бонусы товаров доступны торговым.');
  $t=(object)['salary'=>numWL($x['salary']??-1,0,1000000000),'salesBp'=>$bp,'productBonus'=>$product,'piece'=>numWL($x['piece']??-1,0,100000000),'metric'=>$metric,'at'=>$now];
  if($metric==='none')$t->piece=0;
  $d->payrollTerms->{$id}=$t;
  $details=$w->name.' · Условия оплаты';
 }elseif($op==='payrollAccrue'){
  $month=payrollPeriodWL($x['month']??'');$s=payrollSlipWL($f,$id,$month);
  $salary=numWL($x['salary']??-1,0,1000000000);$premium=numWL($x['premium']??-1,0,1000000000);
  // Existing documents retain their previous calculated amounts until a
  // deliberate recalculation is requested. This also preserves legacy KPI.
  $t=$s->terms??payrollTermsWL($d,$id);$m=payrollMetricsWL($a,$id,$month,$t);
  $recalc=($x['recalc']??false)===true;
  $kpi=$s&&!$recalc?(int)$s->kpi:$m->total;
  checkWL($kpi>=0&&$kpi<=100000000000&&$salary+$premium+$kpi>0,'Нечего начислять.');
  checkWL($salary+$premium+$kpi>=($s->paid??0),'Начисление не может быть меньше уже выданной суммы.');
  if($s){
   checkWL($salary!==$s->salary||$premium!==$s->premium||$kpi!==$s->kpi,'Начисление уже сохранено в этой сумме.');
   $s->revisions??=[];
   $s->revisions[]=(object)['at'=>$s->updatedAt??$s->at,'salary'=>$s->salary,'premium'=>$s->premium,'kpi'=>$s->kpi,'author'=>$s->author??'','metrics'=>$s->metrics??null];
  }else{
   // Report period follows month-end (or today for the current month); creation
   // time is separate. Old slips retain their original posting date.
   $posting=$month===payrollMonthWL($now)?$now:(new DateTimeImmutable($month.'-01 00:00:00',new DateTimeZone('Europe/Moscow')))->modify('+1 month')->getTimestamp()*1000-1;
   $s=(object)['id'=>++$f->seq,'worker'=>$id,'month'=>$month,'paid'=>0,'at'=>$posting,'createdAt'=>$now];
   $f->slips[]=$s;
  }
  $s->salary=$salary;$s->premium=$premium;$s->kpi=$kpi;$s->updatedAt=$now;$s->author=$who;$s->terms=$t;
  if($recalc||!isset($s->revisions))$s->metrics=$m;
  $details=$w->name.' · '.$month.' · '.(payrollEarnedWL($s)/100).' ₽';
 }else{
  $month=payrollPeriodWL($x['month']??'');$s=payrollSlipWL($f,$id,$month);
  checkWL($s&&($x['slip']??-1)===$s->id,'Начисление не найдено.');
  $n=numWL($x['n']??-1,1,100000000000);$from=numWL($x['from']??-1);$acc=getWL($f->accounts,$from);
  $key=$x['key']??'';checkWL(is_string($key)&&preg_match('/^[a-zA-Z0-9-]{12,80}$/D',$key),'Повторите оформление выплаты.');
  foreach($f->book as $e)checkWL(($e->payrollKey??null)!==$key,'Эта выплата уже проведена.');
  $left=payrollEarnedWL($s)-(int)$s->paid;
  $balance=(int)($acc->start??0);
  foreach($f->book as $e)$balance+=($e->to===$from?$e->n:0)-($e->from===$from?$e->n:0);
  checkWL($n<=$left&&$n<=$balance,'Проверьте сумму к выплате и остаток счёта.');
  $entry=(object)['id'=>++$f->seq,'title'=>($n===$left?'Зарплата':'Аванс').' · '.$w->name,'n'=>$n,'from'=>$from,'to'=>null,'at'=>$now,'author'=>$who,'category'=>'Зарплата','slip'=>$s->id,'worker'=>$id,'payrollKey'=>$key];
  array_unshift($f->book,$entry);$s->paid+=$n;
  $details=$w->name.' · '.$month.' · '.($n/100).' ₽';
 }
 $d->changes??=[];
 array_unshift($d->changes,(object)['at'=>$now,'by'=>$who,'op'=>match($op){'payrollTerms'=>'Условия зарплаты','payrollAccrue'=>'Начисление зарплаты',default=>'Выплата зарплаты'},'id'=>$id,'shop'=>-1,'details'=>$details]);
 return true;
}
