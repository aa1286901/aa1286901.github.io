<?php
declare(strict_types=1);
// Server configuration only. Keep the Apple key outside the web root.
const APPLE='https://appleid.apple.com';
const CALLBACK='https://ahmedov.online/apps/auth.php?action=callback';
header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
header('X-Content-Type-Options: nosniff');
function respond($v,$status=200){
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($v);
    exit;
}
function redirectTo($url){header('Location: '.$url,true,303);exit;}
function check($ok){if(!$ok)throw new RuntimeException('Invalid Apple response');}
function enc($s){return rtrim(strtr(base64_encode($s),'+/','-_'),'=');}
function dec($s){$v=base64_decode(strtr($s,'-_','+/'),true);check($v!==false);return $v;}
function der($tag,$data){
    $n=strlen($data);
    return chr($tag).($n<128?chr($n):($n<256?"\x81".chr($n):"\x82".pack('n',$n))).$data;
}
function derInt($v){return der(2,(ord($v[0])>127?"\x00":'').$v);}
function appleRequest($path,$body=null){
    $c=curl_init(APPLE.'/auth/'.$path);
    curl_setopt_array($c,[CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>15,CURLOPT_RETURNTRANSFER=>true,CURLOPT_FOLLOWLOCATION=>false]);
    if($body!==null)curl_setopt($c,CURLOPT_POSTFIELDS,http_build_query($body));
    $result=curl_exec($c);
    check(curl_getinfo($c,CURLINFO_HTTP_CODE)===200 && is_string($result));
    $data=json_decode($result,true);check(is_array($data));return $data;
}
function clientSecret($id,$team,$kid,$pem){
    $msg=enc(json_encode(['alg'=>'ES256','kid'=>$kid])).'.'.enc(json_encode(['iss'=>$team,'iat'=>time(),'exp'=>time()+180,'aud'=>APPLE,'sub'=>$id]));
    check(openssl_sign($msg,$sig,$pem,OPENSSL_ALGO_SHA256));
    $offset=2;$raw='';
    for($i=0;$i<2;$i++){
        check(ord($sig[$offset++])===2);
        $len=ord($sig[$offset++]);$num=ltrim(substr($sig,$offset,$len),"\0");$offset+=$len;
        check(strlen($num)<=32);$raw.=str_pad($num,32,"\0",STR_PAD_LEFT);
    }
    return $msg.'.'.enc($raw);
}
function identity($token,$nonce,$id,$keys){
    $parts=explode('.',$token);check(count($parts)===3);
    [$h,$payload,$sig]=$parts;$header=json_decode(dec($h),true);
    check(($header['alg']??'')==='RS256' && isset($header['kid']));
    foreach($keys as $k){
        if($k['kid']!==$header['kid']||$k['kty']!=='RSA'||$k['alg']!=='RS256'||$k['use']!=='sig')continue;
        $rsa=der(48,derInt(dec($k['n'])).derInt(dec($k['e'])));
        $pub=der(48,hex2bin('300d06092a864886f70d0101010500').der(3,"\0".$rsa));
        $pem="-----BEGIN PUBLIC KEY-----\n".chunk_split(base64_encode($pub),64,"\n")."-----END PUBLIC KEY-----\n";
        check(openssl_verify($h.'.'.$payload,dec($sig),$pem,OPENSSL_ALGO_SHA256)===1);
        $p=json_decode(dec($payload),true);
        check(($p['iss']??'')===APPLE&&($p['aud']??'')===$id&&($p['exp']??0)>time()&&($p['iat']??0)>time()-600&&$p['iat']<=time()+60&&hash_equals($nonce,$p['nonce']??'')&&!empty($p['sub']));
        return substr(hash('sha256',$p['sub']),0,10);
    }
    throw new RuntimeException('No key');
}
if(defined('POCKET_TEST'))return;
ini_set('display_errors','0');
$id=getenv('POCKET_APPLE_ID');$team=getenv('POCKET_APPLE_TEAM');$kid=getenv('POCKET_APPLE_KID');
$keyFile=getenv('POCKET_APPLE_KEY_PATH');
$ready=$id&&$team&&$kid&&$keyFile&&is_readable($keyFile)&&extension_loaded('openssl')&&extension_loaded('curl');
$action=$_GET['action']??'status';
if(!$ready)respond(['enabled'=>false],$action==='status'?200:503);
ini_set('session.use_strict_mode','1');ini_set('session.use_only_cookies','1');
session_name('__Host-PocketAuth');
session_set_cookie_params(['path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
session_start();
if(($_SESSION['until']??0)<time())unset($_SESSION['account']);
if($action==='status')respond(['enabled'=>true,'account'=>$_SESSION['account']??null]);
if($action==='logout'&&$_SERVER['REQUEST_METHOD']==='POST'&&($_SERVER['HTTP_ORIGIN']??'')==='https://ahmedov.online'&&($_SERVER['HTTP_X_POCKET']??'')==='1'){
    $_SESSION=[];session_destroy();respond(['ok'=>true]);
}
if($action==='start'){
    $_SESSION['flow']=['state'=>enc(random_bytes(32)),'nonce'=>enc(random_bytes(32)),'expires'=>time()+300];
    redirectTo(APPLE.'/auth/authorize?'.http_build_query(['client_id'=>$id,'redirect_uri'=>CALLBACK,'response_type'=>'code','response_mode'=>'query','state'=>$_SESSION['flow']['state'],'nonce'=>$_SESSION['flow']['nonce']]));
}
if($action==='callback'){
    try{
        $flow=$_SESSION['flow']??null;
        check($flow&&$flow['expires']>=time()&&hash_equals($flow['state'],$_GET['state']??''));
        unset($_SESSION['flow']);
        check(is_string($_GET['code']??null));
        $tokens=appleRequest('token',['client_id'=>$id,'client_secret'=>clientSecret($id,$team,$kid,file_get_contents($keyFile)),'grant_type'=>'authorization_code','redirect_uri'=>CALLBACK,'code'=>$_GET['code']]);
        $user=identity($tokens['id_token']??'',$flow['nonce'],$id,appleRequest('keys')['keys']);
        session_regenerate_id(true);$_SESSION=['account'=>$user,'until'=>time()+3600];
        redirectTo('/apps/#accounts');
    }catch(Throwable $e){redirectTo('/apps/#login-error');}
}
respond(['error'=>'Unsupported request'],400);
