<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
function reply($data, $status=200) {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'GET') reply(['error'=>'GET only'],405);
if (!function_exists('curl_init')) reply(['error'=>'Требуется PHP cURL'],503);
if (isset($_GET['health'])) reply(['ok'=>true]);
$q = is_string($_GET['q']??null) ? trim($_GET['q']) : '';
$region = $_GET['region']??'RU';
if (!is_string($region) || !in_array($region,explode(' ','RU US KZ TR AM GE UA BY DE GB AE CA FR IT JP IN PL ES'),true) ||
    strlen($q)>240 || !preg_match('//u',$q)) reply(['error'=>'Проверьте запрос и регион'],400);
$params=['country'=>strtolower($region),'entity'=>'software','limit'=>24];
$type='lookup';
if ($q==='') $params['id']='686449807,650377962,1091189122,324684580,310633997,544007664,6448311069,535886823,585027354,989804926,284815942,311867728,1102724019,363590051,379693831,361309726';
elseif(preg_match('~^https://apps\.apple\.com/(?:[a-z]{2}/)?app/(?:[^/]+/)?id([0-9]{5,12})(?:[/?#].*)?$~i',$q,$m)) $params['id']=$m[1];
elseif(preg_match('/^(?:id)?([0-9]{5,12})$/D',$q,$m))$params['id']=$m[1];
elseif(preg_match('/^[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+){2,}$/D',$q))$params['bundleId']=$q;
else { $type='search'; $params['term']=$q; }
$url='https://itunes.apple.com/'.$type.'?'.http_build_query($params,'','&',PHP_QUERY_RFC3986);
$cache=sys_get_temp_dir().'/pocket-'.hash('sha256',__DIR__.$url);
if(is_file($cache) && filemtime($cache)>time()-900){
    $hit=json_decode((string)@file_get_contents($cache),true);
    if(isset($hit['items']))reply($hit);
}
$c=curl_init($url);
curl_setopt_array($c,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>13,CURLOPT_ENCODING=>'',CURLOPT_USERAGENT=>'PocketStore/1.0 (ahmedov.online)',CURLOPT_HTTPHEADER=>['Accept: application/json']]);
$raw=curl_exec($c);
$data=json_decode((string)$raw,true);
if(curl_getinfo($c,CURLINFO_HTTP_CODE)!==200 || !is_array($data['results']??null))reply(['error'=>'App Store временно недоступен. Попробуйте позже.'],502);
$items=[];
foreach($data['results'] as $x){
    if(empty($x['trackId'])||empty($x['trackName']))continue;
    $items[]=['id'=>(string)$x['trackId'],'name'=>$x['trackName'],'artist'=>$x['artistName']??'','icon'=>$x['artworkUrl100']??'','category'=>$x['primaryGenreName']??'','version'=>$x['version']??'','ios'=>$x['minimumOsVersion']??'','size'=>round((float)($x['fileSizeBytes']??0)/1048576),'rating'=>round($x['averageUserRating']??0,1),'info'=>$x['description']??'','images'=>array_slice($x['screenshotUrls']??[],0,5),'region'=>$region,'price'=>($x['price']??-1)==0?'Бесплатно':($x['formattedPrice']??'')];
}
$out=['items'=>$items];
if(!is_link($cache) && mt_rand(1,20)===1)foreach(glob(sys_get_temp_dir().'/pocket-'.str_repeat('[a-f0-9]',64))?:[] as $old)if(@filemtime($old)<time()-86400)@unlink($old);
$tmp=@tempnam(sys_get_temp_dir(),'pkt');
if($tmp){if(@file_put_contents($tmp,json_encode($out))!==false)@rename($tmp,$cache);@unlink($tmp);}
reply($out);
