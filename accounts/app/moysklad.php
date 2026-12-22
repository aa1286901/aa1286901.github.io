<?php
declare(strict_types=1);
if(!defined('WL')){http_response_code(404);exit;}
function msScanText($v): string {
 return is_string($v)?mb_substr($v,0,500):'';
}
function msScanRow(array $r): array {
 $tags=array_values(array_filter(array_map('msScanText',is_array($r['tags']??null)?$r['tags']:[])));
 $attrs=[];foreach(($r['attributes']??[]) as $x)if(is_array($x)&&!empty($x['name']))$attrs[]=msScanText($x['name']);
 $prices=[];foreach(($r['salePrices']??[]) as $x)if(is_array($x)&&!empty($x['priceType']['name']))$prices[]=msScanText($x['priceType']['name']);
 $images=$r['images']['meta']['size']??null;
 return [
  'id'=>msId($r),'name'=>msScanText($r['name']??''),'path'=>msScanText($r['pathName']??''),'article'=>msScanText($r['article']??''),
  'moment'=>msScanText($r['moment']??''),'sum'=>is_numeric($r['sum']??null)?(float)$r['sum']:null,
  'archived'=>($r['archived']??false)===true,'tags'=>$tags,'attributes'=>array_values(array_unique($attrs)),'prices'=>array_values(array_unique($prices)),
  'images'=>is_int($images)&&$images>=0?$images:null,'fields'=>array_keys($r),'contactType'=>msScanText($r['companyType']??'')
 ];
}
// A fixed allowlist prevents the client from turning the scanner into an arbitrary URL proxy.
function msEndpoints(): array {
 $kinds=explode(' ','productfolder product variant bundle service assortment counterparty employee organization store group project contract customentity country uom currency expenseitem saleschannel customerorder demand salesreturn invoiceout purchaseorder supply purchasereturn invoicein move inventory enter loss paymentin paymentout cashin cashout retailstore retaildemand retailsalesreturn retailshift task processingorder processing processingplan processingstage processingprocess internalorder shipmentout shipmentin commissionreportin commissionreportout prepayment prepaymentreturn');
 $paths=[];foreach($kinds as $k)$paths[$k]='entity/'.$k;
 return $paths+['pricetype'=>'context/companysettings/pricetype','stockall'=>'report/stock/all','stockbystore'=>'report/stock/bystore','counterpartyreport'=>'report/counterparty','entitymetadata'=>'entity/metadata'];
}
function msGet(string $path,array $params=[]): array {
 global $config;
 $token=trim((string)($config['token']??''));
 if($token===''||preg_match('/[\r\n]/',$token))reject('В закрытом файле настроек workline-private.php отсутствует токен МойСклад.',503);
 if(!function_exists('curl_init'))reject('На хостинге не включено расширение PHP cURL.',503);
 $ch=curl_init('https://api.moysklad.ru/api/remap/1.2/'.$path.($params?'?'.http_build_query($params):''));
 curl_setopt_array($ch,[CURLOPT_HTTPHEADER=>['Authorization: Bearer '.$token,'Accept: application/json;charset=utf-8'],CURLOPT_ENCODING=>'gzip',CURLOPT_RETURNTRANSFER=>true,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>8,CURLOPT_TIMEOUT=>24,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS]);
 $body=curl_exec($ch);$status=curl_getinfo($ch,CURLINFO_RESPONSE_CODE);curl_close($ch);
 if($status!==200||!is_string($body))reject(match($status){
  401=>'МойСклад не принял токен (401).',403=>'МойСклад не предоставил доступ к разделу (403).',404=>'Раздел не поддерживается API (404).',
  429=>'МойСклад ограничил число запросов (429). Повторите позже.',default=>'МойСклад вернул HTTP '.$status.'.'
 },502);
 $data=json_decode($body,true);if(!is_array($data))reject('МойСклад вернул неизвестный формат ответа.',502);
 return $data;
}
function msScan(array $in): never {
 $kind=$in['kind']??'';$offset=$in['offset']??0;$paths=msEndpoints();
 if(!is_string($kind)||!isset($paths[$kind])||!is_int($offset)||$offset<0||$offset>1000000)reject('Недопустимый раздел или страница.');
 $params=in_array($kind,['pricetype','entitymetadata'],true)?[]:['limit'=>100,'offset'=>$offset];
 if(function_exists('msDocKinds')&&isset(msDocKinds()[$kind])){$filters=[];foreach(['from'=>'>=','to'=>'<='] as $key=>$op)if(!empty($in[$key])){$date=msDocDate($in[$key]);if(strlen($date)!==10)reject('Проверьте даты.');$filters[]='moment'.$op.$date.($key==='to'?' 23:59:59':' 00:00:00');}if($filters)$params['filter']=implode(';',$filters);}
 $data=msGet($paths[$kind],$params);
 if($kind==='entitymetadata'){
  $rows=[];foreach($data as $name=>$item)if(is_array($item)&&$name!=='meta')$rows[]=['name'=>$name]+$item;
  $total=count($rows);
 }elseif(array_is_list($data)){$rows=$data;$total=count($rows);}
 elseif(is_array($data['rows']??null)&&is_int($data['meta']['size']??null)){$rows=$data['rows'];$total=$data['meta']['size'];}
 else reject('МойСклад вернул неизвестный формат ответа.',502);
 $next=$offset+count($rows);
 if($next===$offset&&$offset<$total)reject('Пустая страница до конца списка. Повторите сканирование.',502);
 $out=[];foreach($rows as $r)if(is_array($r))$out[]=msScanRow($r);
 jsonOut(['kind'=>$kind,'total'=>$total,'next'=>$next,'rows'=>$out]);
}
