<?php
declare(strict_types=1);
define('WL',true);
function reject(string $msg,int $status=400):never {throw new RuntimeException($msg,$status);}
function verify($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
require __DIR__.'/app/scope.php';
require __DIR__.'/app/operations.php';
require __DIR__.'/app/counterparties.php';
$a=json_decode(file_get_contents('/tmp/owner.json'));
$a->data->counterparties=[];
$a->stock->docs=[(object)['id'=>20,'supplier'=>'Private','lines'=>[]],(object)['id'=>21,'supplier'=>'Private','lines'=>[]],(object)['id'=>22,'supplier'=>'private','lines'=>[]]];
$a->data->receipts=[(object)['id'=>90,'supplier'=>'Private','n'=>3]];
cpEnsureWL($a);
$buyer=cpByShopWL($a,0);
verify(count($a->data->counterparties)===4,'Two buyers and two distinct legacy supplier labels');
$supplier=cpFindWL($a,$a->stock->docs[0]->counterpartyId);
verify($supplier->id!==$buyer->id&&$supplier->shop===null,'Same name is not an implicit merge');
verify($a->stock->docs[1]->counterpartyId===$supplier->id&&$a->data->receipts[0]->counterpartyId===$supplier->id,'Exact legacy label preserved');
verify($a->stock->docs[2]->counterpartyId!==$supplier->id,'Case variants are distinct');
$one=json_encode($a);cpEnsureWL($a);verify(json_encode($a)===$one,'Migration is idempotent');
try{cpExecuteWL($a,['op'=>'counterpartyLink','source'=>$supplier->id,'target'=>$buyer->id],3);throw new LogicException('ROP link allowed');}catch(RuntimeException $e){verify($e->getCode()===403,'Only owner may link counterparties');}
cpExecuteWL($a,['op'=>'counterpartyLink','source'=>$supplier->id,'target'=>$buyer->id],5);
verify($buyer->supplier&&$a->stock->docs[0]->counterpartyId===$buyer->id&&$a->data->receipts[0]->counterpartyId===$buyer->id,'Explicit merge retains both roles and references');
verify($a->shops[0]==='Private'&&$a->stock->docs[0]->id===20&&$a->stock->docs[0]->supplier==='Private','No source name or transaction change');
$wh=json_decode(json_encode($a));cpScopeWL($wh,1);
verify(count($wh->data->counterparties)===3,'Warehouse has active operational identities only');
$readonly=json_decode(json_encode($a));cpScopeWL($readonly,3);
verify(count($readonly->data->counterparties)===3,'ROP sees active counterparties');
$rep=json_decode(json_encode($a));cpScopeWL($rep,0);verify(!isset($rep->data->counterparties),'Trading does not receive supplier registry');
$driver=json_decode(json_encode($a));cpScopeWL($driver,2);verify(!isset($driver->data->counterparties),'Driver does not receive supplier registry');
cpExecuteWL($a,['op'=>'counterpartyRole','id'=>$buyer->id,'buyer'=>false],5);
verify(!cpBuyerWL($a,0)&&$a->shops[0]==='Private','Supplier-only preserves original imported index');
$salesRep=json_decode(json_encode($a));cpScopeWL($salesRep,0);verify($salesRep->shops[0]===''&&$salesRep->shops[1]==='Assigned','Supplier-only is hidden, assigned buyer index stable');
$lead=json_decode(json_encode($a));cpScopeWL($lead,3);verify($lead->shops[0]==="Private"&&!cpBuyerWL($lead,0),"ROP sees supplier without enabling buyer status");
cpExecuteWL($a,['op'=>'counterpartyRole','id'=>$buyer->id,'buyer'=>true],5);verify(cpBuyerWL($a,0),'Role restoration');
$a->data->orders[]=(object)['i'=>0];
try{cpExecuteWL($a,['op'=>'counterpartyRole','id'=>$buyer->id,'buyer'=>false],5);throw new LogicException('History reclassified');}catch(RuntimeException $e){verify($e->getCode()===403,'No hiding buyers with history');}
echo "Counterparty identity, permissions and references OK\n";
