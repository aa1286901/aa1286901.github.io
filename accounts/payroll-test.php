<?php
declare(strict_types=1);
// Isolated fixture: no database, user records or physical payments.
define('WL',true);
function reject($message,$status=400): never {throw new RuntimeException($message,$status);}
require __DIR__.'/app/scope.php';
require __DIR__.'/app/operations.php';
function pcheck($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
function denied(callable $fn){try{$fn();}catch(RuntimeException $e){pcheck($e->getCode()===403,$e->getMessage());return;}throw new RuntimeException('Expected permission or validation denial');}
$now=moment();$month=payrollMonthWL($now);
$a=(object)['data'=>(object)['reps'=>[(object)['name'=>'Owner'],(object)['name'=>'Rep'],(object)['name'=>'Other']],
 'drivers'=>[(object)['name'=>'Driver']], 'workers'=>(object)['10000'=>(object)['name'=>'Warehouse','role'=>1,'index'=>0]],
 'orders'=>[(object)['id'=>10,'s'=>4,'rep'=>1,'shipDate'=>$now,'paid'=>true,'q'=>[3],'returned'=>[1],'prices'=>[100.0],'rates'=>[2],'run'=>20,'packedByUid'=>10000,'packedAt'=>$now],
 (object)['id'=>11,'s'=>4,'rep'=>1,'shipDate'=>$now,'paid'=>false,'q'=>[1],'prices'=>[100.0],'rates'=>[2]]],
 'trips'=>[(object)['id'=>20,'driver'=>0,'end'=>$now]]],
 'fin'=>(object)['seq'=>1000,'accounts'=>[(object)['id'=>0,'title'=>'Test cash','start'=>5000000]],
 'staff'=>[(object)['id'=>101,'name'=>'Rep'],(object)['id'=>102,'name'=>'Other'],(object)['id'=>200,'name'=>'Driver'],(object)['id'=>10000,'name'=>'Warehouse']],
 'slips'=>[],'book'=>[]]];
$run=fn($x,$role=5,$uid=0)=>payrollExecuteWL($a,$x,$uid,$role,0,'Fixture');
$term=['op'=>'payrollTerms','worker'=>101,'salary'=>4000000,'salesBp'=>100,'productBonus'=>true,'metric'=>'paidOrders','piece'=>500];
denied(fn()=>$run($term,6,10000));pcheck($run($term),'Owner terms');
$m=payrollMetricsWL($a,101,$month,payrollTermsWL($a->data,101));
pcheck($m->revenue===20000&&$m->product===400&&$m->commission===200&&$m->piece===500&&$m->total===1100,'Net paid sales and piecework');
$driverTerms=(object)['metric'=>'trips','piece'=>5000,'salesBp'=>100,'productBonus'=>false];
pcheck(payrollMetricsWL($a,200,$month,$driverTerms)->total===5200,'Driver attribution');
$warehouseTerms=(object)['metric'=>'packed','piece'=>1000,'salesBp'=>100,'productBonus'=>false];
pcheck(payrollMetricsWL($a,10000,$month,$warehouseTerms)->total===1200,'Warehouse attribution');
$acc=['op'=>'payrollAccrue','worker'=>101,'month'=>$month,'salary'=>4000000,'premium'=>10000];
denied(fn()=>$run($acc,0,1));pcheck($run($acc,6,10000),'Bookkeeper accrual');
$s=$a->fin->slips[0];pcheck(payrollEarnedWL($s)===4011100&&$s->paid===0&&count($a->fin->book)===0,'Accrual does not move cash');
denied(fn()=>$run($acc));pcheck(count($a->fin->slips)===1,'Duplicate month accrual prevented');
$pay=['op'=>'payrollPay','worker'=>101,'month'=>$month,'slip'=>$s->id,'from'=>0,'n'=>1500000,'key'=>'payroll-fixture-1'];
denied(fn()=>$run($pay,2,10001));pcheck($run($pay,6,10000),'Partial payout');
pcheck($s->paid===1500000&&count($a->fin->book)===1&&$a->fin->book[0]->slip===$s->id&&$a->fin->book[0]->n===1500000,'Payroll payment link');
denied(fn()=>$run($pay));denied(fn()=>$run(array_replace($pay,['n'=>999999999,'key'=>'payroll-fixture-2'])));
denied(fn()=>$run(array_replace($acc,['salary'=>0,'premium'=>0])));
pcheck($run(array_replace($acc,['premium'=>20000]))&&count($s->revisions)===1&&$s->paid===1500000,'Correction does not rewrite payment');
$left=payrollEarnedWL($s)-$s->paid;
pcheck($run(array_replace($pay,['n'=>$left,'key'=>'payroll-fixture-3']))&&payrollEarnedWL($s)===$s->paid,'Final payout closes liability');
$otherPeriod=gmdate('Y-m',strtotime($month.'-01 UTC -1 month'));
pcheck($run(array_replace($acc,['month'=>$otherPeriod,'premium'=>0]))&&count($a->fin->slips)===2,'Separate month document');
$self=payrollViewWL($a,1,0,1);
pcheck(count($self->slips)===2&&count($self->payments)===2&&!isset($self->payments[0]->from),'Own history, no bank IDs');
$other=payrollViewWL($a,2,0,2);pcheck(!$other->slips&&!$other->payments,'No other employee pay');
$copy=fn()=>json_decode(json_encode($a));
payrollProtectWL($a,$copy());
$b=$copy();$b->fin->slips[0]->paid=0;denied(fn()=>payrollProtectWL($a,$b));
$b=$copy();array_shift($b->fin->book);denied(fn()=>payrollProtectWL($a,$b));
$b=$copy();$b->data->payrollTerms->{101}->salary=0;denied(fn()=>payrollProtectWL($a,$b));
echo "Payroll fixture OK\n";
