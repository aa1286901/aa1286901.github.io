<?php
declare(strict_types=1);
if (!defined('WL')) {http_response_code(404); exit;}
function reject(string $message,int $status=400): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error'=>$message],JSON_UNESCAPED_UNICODE); exit;
}
function jsonOut(mixed $value): never {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($value,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);exit;
}
function db(): PDO {
    global $config;
    static $db;
    if(isset($db)) return $db;
    $db=new PDO('mysql:host='.$config['host'].';dbname='.$config['database'].';charset=utf8mb4',$config['user'],$config['password'],[
        PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false
    ]);
    return $db;
}
function query(string $sql,array $params=[]): PDOStatement {
    $q=db()->prepare($sql);$q->execute($params);return $q;
}
function schema(): void {
    foreach([
        'wl_source'=>'kind VARCHAR(60) NOT NULL, uid VARCHAR(64) NOT NULL, label VARCHAR(255), body LONGTEXT NOT NULL, synced TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, PRIMARY KEY(kind,uid)',
        'wl_progress'=>'kind VARCHAR(60) PRIMARY KEY, cursor_n BIGINT NOT NULL, total_n BIGINT NOT NULL, updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
        'wl_state'=>'id TINYINT PRIMARY KEY, version BIGINT NOT NULL, body LONGTEXT NOT NULL, updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP',
        'wl_log'=>'id BIGINT AUTO_INCREMENT PRIMARY KEY, event VARCHAR(100), created TIMESTAMP DEFAULT CURRENT_TIMESTAMP'
    ] as $table=>$fields)db()->exec("CREATE TABLE IF NOT EXISTS $table ($fields) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}
function types(): array {
    return ['organization'=>'Организации','store'=>'Склады','employee'=>'Сотрудники','counterparty'=>'Контрагенты','productfolder'=>'Группы товаров','product'=>'Товары','variant'=>'Модификации','bundle'=>'Комплекты','service'=>'Услуги','uom'=>'Единицы измерения','currency'=>'Валюты','customerorder'=>'Заказы покупателей','demand'=>'Отгрузки','purchaseorder'=>'Заказы поставщикам','supply'=>'Приёмки','move'=>'Перемещения','salesreturn'=>'Возвраты покупателей','purchasereturn'=>'Возвраты поставщикам','paymentin'=>'Входящие платежи','paymentout'=>'Исходящие платежи','cashin'=>'Приходные ордера','cashout'=>'Расходные ордера','inventory'=>'Инвентаризации','enter'=>'Оприходования','loss'=>'Списания'];
}
function ms(string $path):array {
    global $config;
    $token=trim($config['token']??'');
    if(!$token||preg_match('/[\r\n]/',$token))reject('Заполните token в закрытом файле настроек.');
    if(!function_exists('curl_init'))reject('На хостинге отключён PHP cURL.');
    $ch=curl_init('https://api.moysklad.ru/api/remap/1.2/'.$path);
    curl_setopt_array($ch,[CURLOPT_HTTPHEADER=>['Authorization: Bearer '.$token,'Accept: application/json;charset=utf-8'],CURLOPT_ENCODING=>'gzip',CURLOPT_RETURNTRANSFER=>true,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>6,CURLOPT_TIMEOUT=>25]);
    $body=curl_exec($ch);$code=curl_getinfo($ch,CURLINFO_RESPONSE_CODE);
    if($code!==200||!is_string($body))reject(match($code){401=>'МойСклад отклонил токен',403=>'Нет доступа к разделу',429=>'Лимит запросов. Продолжите через минуту.',default=>'МойСклад недоступен. Код '.$code},502);
    return json_decode($body,true,512,JSON_THROW_ON_ERROR);
}
function sourcePage(string $type,int $offset,int $size):array {
    $data=ms("entity/$type?limit=$size&offset=$offset");
    if(!is_array($data['rows']??null)||!is_int($data['meta']['size']??null))reject('Неожиданный формат ответа.');
    return $data;
}
function batch(string $type,int $offset):array {
    return storePage($type,$offset,sourcePage($type,$offset,40));
}
function storePage(string $type,int $offset,array $data):array {
    $total=$data['meta']['size'];$next=$offset+count($data['rows']);
    if($next===$offset&&$offset<$total)reject('Нет данных на странице, повторите позднее.');
    db()->beginTransaction();
    query('INSERT IGNORE INTO wl_progress (kind,cursor_n,total_n) VALUES (?,0,0)',[$type]);
    $cursor=query('SELECT cursor_n FROM wl_progress WHERE kind=? FOR UPDATE',[$type])->fetchColumn();
    if((int)$cursor!==$offset&&$offset!==0)reject('Другая вкладка изменила прогресс. Обновите страницу.',409);
    foreach($data['rows'] as $row){
        if(empty($row['id']))reject('Нет идентификатора записи.');
        query('INSERT INTO wl_source(kind,uid,label,body) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE label=VALUES(label),body=VALUES(body)',[$type,$row['id'],mb_substr((string)($row['name']??$row['id']),0,255),json_encode($row,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)]);
    }
    query('UPDATE wl_progress SET cursor_n=?,total_n=? WHERE kind=?',[$next,$total,$type]);
    query('INSERT INTO wl_log(event) VALUES (?)',["$type $next/$total"]);
    db()->commit();return ['offset'=>$next,'total'=>$total];
}
function route(string $action, array $in):never {
    $type=$in['type']??'organization';
    if(!isset(types()[$type]))reject('Неизвестный раздел');
    $offset=max(0,(int)($in['offset']??0));
    switch($action){
    case 'inspect':jsonOut(sourcePage($type,$offset,3));
    case 'meta':jsonOut(ms("entity/$type/metadata"));
    case 'connect':jsonOut(ms('context/employee'));
    case 'batch':jsonOut(batch($type,$offset));
    case 'status':jsonOut(['progress'=>query('SELECT * FROM wl_progress')->fetchAll(PDO::FETCH_ASSOC),'log'=>query('SELECT * FROM wl_log ORDER BY id DESC LIMIT 10')->fetchAll(PDO::FETCH_ASSOC)]);
    case 'buyerids':
        // Only use fully imported document sections; never mutate source or working state.
        $ids=[];
        foreach(['customerorder','demand'] as $kind){
            $p=query('SELECT cursor_n,total_n FROM wl_progress WHERE kind=?',[$kind])->fetch(PDO::FETCH_ASSOC);
            if(!$p||(int)$p['cursor_n']<(int)$p['total_n'])continue;
            $q=query('SELECT body FROM wl_source WHERE kind=?',[$kind]);
            while($row=$q->fetch(PDO::FETCH_ASSOC)){
                $v=json_decode($row['body'],true,512,JSON_THROW_ON_ERROR);
                $href=$v['agent']['meta']['href']??'';
                if(is_string($href)&&preg_match('~/entity/counterparty/([a-zA-Z0-9_-]+)(?:\\?|$)~',$href,$m))$ids[$m[1]]=true;
            }
        }
        jsonOut(array_keys($ids));
    case 'archive':
        $q=query('SELECT uid,label,body FROM wl_source WHERE kind=? AND label LIKE ? ORDER BY label,uid LIMIT 20 OFFSET ?',[$type,'%'.($in['q']??'').'%',$offset]);
        jsonOut($q->fetchAll(PDO::FETCH_ASSOC));
    case 'load':jsonOut(query('SELECT version,body FROM wl_state WHERE id=1')->fetch(PDO::FETCH_ASSOC)?:['version'=>0,'body'=>null]);
    case 'save':
        $v=(int)$in['version'];$body=$in['body'];
        if(!is_string($body)||strlen($body)>4000000||!isset(json_decode($body,true,512,JSON_THROW_ON_ERROR)['data']['orders']))reject('Проверьте размер и формат данных');
        db()->beginTransaction();
        $saved=$v===0?query('INSERT IGNORE INTO wl_state(id,version,body) VALUES(1,1,?)',[$body]):query('UPDATE wl_state SET version=version+1,body=? WHERE id=1 AND version=?',[$body,$v]);
        if(!$saved->rowCount())reject('Версия изменилась в другой вкладке. Обновите страницу.',409);
        query('INSERT INTO wl_log(event) VALUES (?)',['workline v'.($v+1)]);db()->commit();jsonOut(['version'=>$v+1]);
    default:reject('Неизвестное действие');
    }
}
