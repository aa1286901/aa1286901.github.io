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
  'name'=>msScanText($r['name']??''),'path'=>msScanText($r['pathName']??''),'article'=>msScanText($r['article']??''),
  'archived'=>($r['archived']??false)===true,'tags'=>$tags,'attributes'=>array_values(array_unique($attrs)),'prices'=>array_values(array_unique($prices)),
  'images'=>is_int($images)&&$images>=0?$images:null,'fields'=>array_keys($r),'contactType'=>msScanText($r['companyType']??'')
 ];
}
function msScan(array $in): never {
 global $config;
 $kind=$in['kind']??'';$offset=$in['offset']??0;
 if(!in_array($kind,['productfolder','product','variant','bundle','service','counterparty','store'],true)||!is_int($offset)||$offset<0||$offset>1000000)reject('Недопустимый раздел или страница.');
 $token=trim((string)($config['token']??''));
 if($token===''||preg_match('/[\r\n]/',$token))reject('В закрытом файле настроек workline-private.php отсутствует токен МойСклад.',503);
 if(!function_exists('curl_init'))reject('На хостинге не включено расширение PHP cURL.',503);
 $ch=curl_init('https://api.moysklad.ru/api/remap/1.2/entity/'.$kind.'?'.http_build_query(['limit'=>100,'offset'=>$offset]));
 curl_setopt_array($ch,[CURLOPT_HTTPHEADER=>['Authorization: Bearer '.$token,'Accept: application/json;charset=utf-8'],CURLOPT_ENCODING=>'gzip',CURLOPT_RETURNTRANSFER=>true,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>8,CURLOPT_TIMEOUT=>24,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS]);
 $body=curl_exec($ch);$status=curl_getinfo($ch,CURLINFO_RESPONSE_CODE);curl_close($ch);
 if($status!==200||!is_string($body))reject(match($status){
  401=>'МойСклад не принял токен (401).',403=>'МойСклад не предоставил доступ к разделу (403).',
  429=>'МойСклад ограничил число запросов (429). Повторите позже.',default=>'МойСклад недоступен. HTTP '.$status.'.'
 },502);
 $data=json_decode($body,true);
 if(!is_array($data['rows']??null)||!is_int($data['meta']['size']??null))reject('МойСклад вернул неизвестный формат ответа.',502);
 $rows=$data['rows'];$total=$data['meta']['size'];$next=$offset+count($rows);
 if($next===$offset&&$offset<$total)reject('Пустая страница до конца списка. Повторите сканирование.',502);
 $out=[];foreach($rows as $r)if(is_array($r))$out[]=msScanRow($r);
 jsonOut(['kind'=>$kind,'total'=>$total,'next'=>$next,'rows'=>$out]);
}
