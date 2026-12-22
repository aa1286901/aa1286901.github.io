<?php
declare(strict_types=1);
define('WL',true);
function reject($message,$status=400){throw new RuntimeException($message,$status);}
function db():PDO{static $pdo;return $pdo??=new PDO('mysql:host=127.0.0.1;port=33079;dbname=wl_ci;charset=utf8mb4','wl_ci','ephemeral_ci',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);}
function query($sql,$p=[]){$q=db()->prepare($sql);$q->execute($p);return $q;}
function verify($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
require __DIR__.'/app/ms-import.php';require __DIR__.'/app/ms-documents.php';
const O='11111111-2222-3333-4444-555555555555';const D='21111111-2222-3333-4444-555555555555';const P='31111111-2222-3333-4444-555555555555';const A='41111111-2222-3333-4444-555555555555';const SKU='51111111-2222-3333-4444-555555555555';
function meta($kind,$id,$name=''){return ['meta'=>['href'=>'https://api.moysklad.ru/api/remap/1.2/entity/'.$kind.'/'.$id],'name'=>$name];}
// Fake responses demonstrate real pagination, exact IDs, related payment allocation,
// no external service calls and no changes to the operational workspace.
function msGet($path,$params=[]){
 if($path==='entity/customerorder/'.O)return ['id'=>O,'name'=>'HIST-ORDER','moment'=>'2026-10-01 10:00:00.000','sum'=>960000,'applicable'=>true,'agent'=>meta('counterparty',A,'Shop'),'demands'=>[meta('demand',D)],'positions'=>['meta'=>['size'=>101]]];
 if($path==='entity/customerorder/'.O.'/positions'){$off=$params['offset'];$rows=[];for($i=$off;$i<min($off+100,101);$i++)$rows[]=['id'=>sprintf('61111111-2222-3333-4444-%012d',$i),'assortment'=>meta('product',SKU,'Screwdriver'),'quantity'=>1,'price'=>320000,'discount'=>0];return ['meta'=>['size'=>101],'rows'=>$rows];}
 if($path==='entity/demand/'.D)return ['id'=>D,'name'=>'HIST-SHIP','moment'=>'2026-10-02 10:00:00','sum'=>960000,'agent'=>meta('counterparty',A,'Shop'),'customerOrder'=>meta('customerorder',O)];
 if($path==='entity/paymentin/'.P)return ['id'=>P,'name'=>'HIST-PAY','moment'=>'2026-10-03 10:00:00','sum'=>960000,'agent'=>meta('counterparty',A,'Shop'),'operations'=>[meta('demand',D)+['linkedSum'=>960000]]];
 throw new RuntimeException('Unexpected API request');
}
$o=msDocFetch('customerorder',O);$d=msDocFetch('demand',D);$p=msDocFetch('paymentin',P);
verify(count($o['lines'])===101&&$o['lines'][100]['item']['id']===SKU,'All document positions');
verify($o['links'][0]['id']===D&&$p['links'][0]['id']===D&&$p['links'][0]['amount']===960000.0,'Linked documents/payment');
verify(msDocRef(['meta'=>['href'=>'https://example.com/entity/product/'.SKU]])===null,'No arbitrary source URL');
msDocTables();msTables();db()->beginTransaction();verify(msDocStore($o)&&msDocStore($d)&&msDocStore($p),'First import');verify(!msDocStore($o),'Idempotent');db()->commit();
verify((int)query('SELECT COUNT(*) FROM wla_ms_documents')->fetchColumn()===3,'No duplicates');verify((int)query('SELECT COUNT(*) FROM wla_ms_doc_items')->fetchColumn()===1,'Product index');verify((int)query('SELECT COUNT(*) FROM wla_ms_doc_links')->fetchColumn()===3,'Reverse links');
query('INSERT INTO wla_ms_source(kind,uid,idx,body) VALUES(?,?,?,?)',['product',SKU,0,'{}']);query('INSERT INTO wla_ms_source(kind,uid,idx,body) VALUES(?,?,?,?)',['counterparty',A,1,'{}']);
echo "MoySklad historical document mapping, pagination and idempotence OK\n";
